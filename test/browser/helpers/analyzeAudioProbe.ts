export interface AudioQualityMetrics {
  peak: number;
  clickRate: number;
  correlation: number | null;
  channelRms: number[];
}

interface StoredAudioData {
  channels: Float32Array[];
  sampleRate: number;
}

/** Measures decoded PCM purity; clickRate counts abrupt sample jumps per second. */
export function analyzeAudioProbe(): AudioQualityMetrics {
  const holder = globalThis as unknown as { __audioQualityData?: StoredAudioData };
  const stored = holder.__audioQualityData ?? { channels: [], sampleRate: 48_000 };
  const { channels, sampleRate } = stored;
  const start = Math.floor(sampleRate * 0.25);
  const last = channels[0]?.length ?? 0;
  const end = Math.max(start + 1, last - Math.floor(sampleRate * 0.05));
  const durationSeconds = (end - start) / sampleRate;
  const channelRms: number[] = [];
  let peak = 0;
  let clickRate = 0;
  channels.forEach((data) => {
    let sumSquares = 0;
    let channelPeak = 0;
    data.forEach((value) => {
      channelPeak = Math.max(channelPeak, Math.abs(value));
    });
    for (let i = start; i < end; i += 1) {
      const value = data[i] ?? 0;
      sumSquares += value * value;
    }
    const count = Math.max(1, end - start);
    const rms = Math.sqrt(sumSquares / count);
    const threshold = rms * 0.5;
    let clicks = 0;
    for (let i = start + 1; i < end; i += 1) {
      if (Math.abs((data[i] ?? 0) - (data[i - 1] ?? 0)) > threshold) clicks += 1;
    }
    channelRms.push(rms);
    peak = Math.max(peak, channelPeak);
    clickRate = Math.max(clickRate, clicks / Math.max(durationSeconds, 1e-6));
  });
  let correlation: number | null = null;
  if (channels.length >= 2) {
    const left = channels[0]!;
    const right = channels[1]!;
    let dot = 0;
    let leftEnergy = 0;
    let rightEnergy = 0;
    for (let i = start; i < end; i += 1) {
      const l = left[i] ?? 0;
      const r = right[i] ?? 0;
      dot += l * r;
      leftEnergy += l * l;
      rightEnergy += r * r;
    }
    correlation = dot / Math.max(1e-9, Math.sqrt(leftEnergy * rightEnergy));
  }
  return { peak, clickRate, correlation, channelRms };
}
