// Native MP3 seeks can return the requested currentTime while decoding a different
// frame, especially for variable bit rates. A linear PCM stream has an exact byte
// offset for every sample. Keep the original File for export and never write to disk.
const MAX_BYTES = 48 * 1024 * 1024;
const MAX_SECONDS = 20 * 60;
const SAMPLE_RATE = 44100;

function waveHeader(channels, rate, frames) {
  const data = new DataView(new ArrayBuffer(44));
  const bytesPerFrame = channels * 2;
  const length = frames * bytesPerFrame;
  data.setUint32(0, 0x52494646); // RIFF
  data.setUint32(4, 36 + length, true);
  data.setUint32(8, 0x57415645); // WAVE
  data.setUint32(12, 0x666d7420); // fmt
  data.setUint32(16, 16, true);
  data.setUint16(20, 1, true);
  data.setUint16(22, channels, true);
  data.setUint32(24, rate, true);
  data.setUint32(28, rate * bytesPerFrame, true);
  data.setUint16(32, bytesPerFrame, true);
  data.setUint16(34, 16, true);
  data.setUint32(36, 0x64617461); // data
  data.setUint32(40, length, true);
  return data;
}

export async function decodedMp3Preview(file, duration, current) {
  if (!/\.mp3$/i.test(file.name) && !/^audio\/(mp3|mpeg)$/i.test(file.type)) return null;
  if (!globalThis.OfflineAudioContext || file.size > MAX_BYTES || duration > MAX_SECONDS) return null;
  try {
    const bytes = await file.arrayBuffer();
    if (!current()) return null;
    const context = new OfflineAudioContext(2, 1, SAMPLE_RATE);
    const decoded = await context.decodeAudioData(bytes);
    if (!current() || !decoded.length || decoded.duration > MAX_SECONDS) return null;
    const { numberOfChannels: channels, sampleRate, length } = decoded;
    if (channels !== 1 && channels !== 2) return null;
    const tracks = Array.from({ length: channels }, (_, i) => decoded.getChannelData(i));
    const parts = [waveHeader(channels, sampleRate, length)];
    const chunk = 262144;
    let lastYield = performance.now();
    for (let start = 0; start < length; start += chunk) {
      if (performance.now() - lastYield > 12) {
        await new Promise(resolve => setTimeout(resolve, 0));
        if (!current()) return null;
        lastYield = performance.now();
      }
      const end = Math.min(length, start + chunk);
      const pcm = new DataView(new ArrayBuffer((end - start) * channels * 2));
      let offset = 0;
      for (let frame = start; frame < end; frame++) {
        for (let c = 0; c < channels; c++) {
          const sample = Math.round(tracks[c][frame] * 32768);
          pcm.setInt16(offset, Math.max(-32768, Math.min(32767, sample)), true);
          offset += 2;
        }
      }
      parts.push(new Blob([pcm]));
    }
    return new Blob(parts, { type: "audio/wav" });
  } catch {
    // The native media element can still support files rejected by Web Audio.
    return null;
  }
}
