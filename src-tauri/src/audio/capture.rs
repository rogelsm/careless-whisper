use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};

pub struct RecordingHandle {
    _stream: cpal::Stream,
    pub samples: Arc<Mutex<Vec<f32>>>,
    pub sample_rate: u32,
    pub channels: u16,
    /// Set to true when the buffer reaches max_samples (auto-stop signal).
    pub max_reached: Arc<AtomicBool>,
}

// cpal::Stream is not Send by default on macOS; we only use it from a single
// thread so the impl is safe here.
unsafe impl Send for RecordingHandle {}

pub fn start_capture(max_seconds: u32) -> Result<RecordingHandle, String> {
    let host = cpal::default_host();
    let device = host
        .default_input_device()
        .ok_or("No input device available")?;

    let config = device.default_input_config().map_err(|e| e.to_string())?;

    let device_name = device.name().unwrap_or_else(|_| "unknown".to_string());
    let sample_rate = config.sample_rate().0;
    let channels = config.channels();
    let max_samples = (sample_rate as usize) * (max_seconds as usize) * (channels as usize);

    log::info!(
        "[audio] device='{}', sample_rate={}, channels={}, max_seconds={}",
        device_name, sample_rate, channels, max_seconds
    );

    let samples: Arc<Mutex<Vec<f32>>> = Arc::new(Mutex::new(Vec::new()));
    let samples_clone = samples.clone();
    let max_reached = Arc::new(AtomicBool::new(false));
    let max_reached_clone = max_reached.clone();

    let stream = device
        .build_input_stream(
            &config.into(),
            move |data: &[f32], _| {
                let mut buf = samples_clone.lock().unwrap();
                if buf.len() < max_samples {
                    buf.extend_from_slice(data);
                    if buf.len() >= max_samples {
                        max_reached_clone.store(true, Ordering::Release);
                    }
                }
            },
            |err| log::error!("Audio stream error: {}", err),
            None,
        )
        .map_err(|e| format_cpal_error(e))?;

    stream.play().map_err(|e| format_cpal_error(e))?;

    Ok(RecordingHandle {
        _stream: stream,
        samples,
        sample_rate,
        channels,
        max_reached,
    })
}

/// Converts a cpal BuildStreamError or PlayStreamError into a user-friendly
/// string, specifically detecting microphone permission denial.
fn format_cpal_error(e: impl std::fmt::Display + std::fmt::Debug) -> String {
    let msg = format!("{}", e);
    let debug = format!("{:?}", e);

    // cpal surfaces permission denial in different ways depending on the backend.
    // Check both Display and Debug representations for common keywords.
    let lower_msg = msg.to_lowercase();
    let lower_debug = debug.to_lowercase();
    if lower_msg.contains("permission")
        || lower_msg.contains("denied")
        || lower_debug.contains("permission")
        || lower_debug.contains("denied")
    {
        return "MICROPHONE_PERMISSION_DENIED".to_string();
    }
    msg
}

#[cfg(test)]
mod tests {
    use super::*;

    // Helper struct to test format_cpal_error with custom Display/Debug
    struct FakeError {
        display: String,
        debug: String,
    }

    impl std::fmt::Display for FakeError {
        fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
            write!(f, "{}", self.display)
        }
    }

    impl std::fmt::Debug for FakeError {
        fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
            write!(f, "{}", self.debug)
        }
    }

    #[test]
    fn test_format_cpal_error_permission_in_display() {
        let err = FakeError {
            display: "microphone permission not granted".to_string(),
            debug: "SomeInternalError".to_string(),
        };
        assert_eq!(format_cpal_error(err), "MICROPHONE_PERMISSION_DENIED");
    }

    #[test]
    fn test_format_cpal_error_denied_in_display() {
        let err = FakeError {
            display: "access denied by the system".to_string(),
            debug: "OsError(13)".to_string(),
        };
        assert_eq!(format_cpal_error(err), "MICROPHONE_PERMISSION_DENIED");
    }

    #[test]
    fn test_format_cpal_error_permission_in_debug_only() {
        let err = FakeError {
            display: "unknown error occurred".to_string(),
            debug: "PermissionError { code: 13 }".to_string(),
        };
        assert_eq!(format_cpal_error(err), "MICROPHONE_PERMISSION_DENIED");
    }

    #[test]
    fn test_format_cpal_error_denied_in_debug_only() {
        let err = FakeError {
            display: "stream failed".to_string(),
            debug: "AccessDenied".to_string(),
        };
        assert_eq!(format_cpal_error(err), "MICROPHONE_PERMISSION_DENIED");
    }

    #[test]
    fn test_format_cpal_error_no_permission_keywords() {
        let err = FakeError {
            display: "device not found".to_string(),
            debug: "DeviceNotAvailable".to_string(),
        };
        assert_eq!(format_cpal_error(err), "device not found");
    }

    #[test]
    fn test_format_cpal_error_case_insensitive() {
        let err = FakeError {
            display: "PERMISSION DENIED".to_string(),
            debug: "Error".to_string(),
        };
        assert_eq!(format_cpal_error(err), "MICROPHONE_PERMISSION_DENIED");
    }
}

pub fn stop_capture(handle: RecordingHandle) -> (Vec<f32>, u32, u16) {
    let sample_rate = handle.sample_rate;
    let channels = handle.channels;
    let samples = handle.samples.lock().unwrap().clone();
    let duration_secs = samples.len() as f32 / (sample_rate as f32 * channels as f32);
    log::info!(
        "[audio] stopped: {} samples, {:.1}s, rate={}, channels={}",
        samples.len(), duration_secs, sample_rate, channels
    );
    // Dropping handle stops the stream.
    (samples, sample_rate, channels)
}
