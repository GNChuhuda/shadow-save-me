import { afterEach, describe, expect, it, vi } from 'vitest';
import { Sound } from '../src/audio/sound';

afterEach(() => vi.unstubAllGlobals());

function audioFixture() {
  const playSample = vi.fn();
  const playTone = vi.fn();
  const param = {
    setValueAtTime: vi.fn(), setTargetAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(),
  };
  const buffer = { duration: 0.36 };
  const decode = vi.fn().mockResolvedValue(buffer);
  const fetchSample = vi.fn().mockResolvedValue({ ok: true, arrayBuffer: async () => new ArrayBuffer(0) });
  const sampleSource = vi.fn(() => ({ buffer: null, connect: vi.fn(), start: playSample }));
  class FakeContext {
    state = 'running';
    currentTime = 0;
    decodeAudioData = decode;
    createBufferSource = sampleSource;
    createGain() { return { gain: param, connect: vi.fn() }; }
    createOscillator() {
      return { frequency: param, connect: vi.fn(), start: playTone, stop: vi.fn() };
    }
  }
  vi.stubGlobal('window', { AudioContext: FakeContext });
  vi.stubGlobal('fetch', fetchSample);
  vi.stubGlobal('localStorage', undefined);
  return { sound: new Sound(), fetchSample, decode, buffer, sampleSource, playSample, playTone };
}

describe('移动音效', () => {
  it('碎桥只在进入引雷操作时加载一次，沿用静音开关', async () => {
    const { sound, fetchSample, playSample } = audioFixture();
    sound.unlock();
    expect(fetchSample).toHaveBeenCalledOnce();
    await Promise.all([sound.prepareStorm(), sound.prepareStorm()]);
    await sound.prepareStorm();
    expect(fetchSample).toHaveBeenCalledTimes(2);
    sound.shatter();
    expect(playSample).toHaveBeenCalledOnce();
    sound.setMuted(true);
    sound.shatter();
    expect(playSample).toHaveBeenCalledOnce();
  });

  it('首次操作只加载一次，加载中即时回退，解码后每步只播一段', async () => {
    const { sound, fetchSample, decode, buffer, sampleSource, playSample, playTone } = audioFixture();
    sound.play('step');
    expect(fetchSample).not.toHaveBeenCalled();
    sound.unlock();
    sound.unlock();
    sound.play('step');
    expect(playTone).toHaveBeenCalledOnce();
    await vi.waitFor(() => expect(decode).toHaveBeenCalledOnce());
    expect(fetchSample).toHaveBeenCalledOnce();
    expect(playSample).not.toHaveBeenCalled();

    for (let i = 0; i < 4; i++) sound.play('step');
    expect(playSample.mock.calls).toEqual([
      [0, 0, 0.12], [0, 0.12, 0.12], [0, 0.24, 0.12], [0, 0, 0.12],
    ]);
    expect(sampleSource).toHaveBeenCalledTimes(4);
    expect(sampleSource.mock.results[0].value.buffer).toBe(buffer);
    expect(playTone).toHaveBeenCalledOnce();

    sound.play('blocked');
    expect(playTone).toHaveBeenCalledTimes(2);
    sound.setMuted(true);
    sound.play('step');
    expect(playSample).toHaveBeenCalledTimes(4);
    sound.setMuted(false);
    sound.play('step');
    expect(playSample).toHaveBeenLastCalledWith(0, 0.12, 0.12);
  });

  it('采样无法解码时仍能用原来的合成脚步声', async () => {
    const { sound, decode, playSample, playTone } = audioFixture();
    decode.mockRejectedValueOnce(new Error('decode failed'));
    sound.unlock();
    await vi.waitFor(() => expect(decode).toHaveBeenCalledOnce());
    sound.play('step');
    expect(playSample).not.toHaveBeenCalled();
    expect(playTone).toHaveBeenCalledOnce();
  });
});
