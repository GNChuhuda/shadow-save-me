/// <reference types="vite/client" />
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Music } from '../src/audio/music';

afterEach(() => vi.unstubAllGlobals());

const files = Object.keys(import.meta.glob('../src/audio/music/*.mp3'));

function fixture() {
  const buffer = { duration: 60 };
  const decodeAudioData = vi.fn().mockResolvedValue(buffer);
  const source = () => ({ loop: false, buffer: null, connect: vi.fn(), start: vi.fn(), stop: vi.fn() });
  const createBufferSource = vi.fn(source);
  const gain = { value: 1, setTargetAtTime: vi.fn() };
  const context = {
    createBufferSource, decodeAudioData, currentTime: 3, destination: {},
    createGain: () => ({ gain, connect: vi.fn() }),
  } as unknown as AudioContext;
  const fetchTrack = vi.fn().mockResolvedValue({ ok: true, arrayBuffer: async () => new ArrayBuffer(0) });
  vi.stubGlobal('fetch', fetchTrack);
  vi.stubGlobal('localStorage', undefined);
  return { music: new Music(), context, fetchTrack, decodeAudioData, createBufferSource, gain };
}

describe('关卡配乐', () => {
  it('等待首次交互，每两关共享同一循环，切组和回菜单才停止', async () => {
    const { music, context, fetchTrack, createBufferSource } = fixture();
    music.selectLevel(1);
    expect(fetchTrack).not.toHaveBeenCalled();
    music.attach(context);
    for (let i = 0; i < 15; i++) {
      music.selectLevel(2 * i + 1);
      music.selectLevel(2 * i + 2);
      await vi.waitFor(() => expect(createBufferSource).toHaveBeenCalledTimes(i + 1));
      const node = createBufferSource.mock.results[i].value;
      expect(node.loop).toBe(true);
      expect(node.start).toHaveBeenCalledOnce();
      music.selectLevel(2 * i + 1);
      expect(node.stop).not.toHaveBeenCalled();
      expect(fetchTrack).toHaveBeenCalledTimes(i + 1);
      expect(fetchTrack.mock.calls[i][0]).toContain(`/music/${String(i + 1).padStart(2, '0')}-`);
      const name = new URL(fetchTrack.mock.calls[i][0]).pathname.split('/').at(-1);
      expect(files).toContain(`../src/audio/music/${name}`);
    }
    music.selectLevel(null);
    for (const { value } of createBufferSource.mock.results) expect(value.stop).toHaveBeenCalledOnce();
  });

  it('借影十关只加载五首新曲，同组换关和终战重试都延续播放', async () => {
    const { music, context, fetchTrack, createBufferSource } = fixture();
    const names = ['11-first-flight', '12-fox-feint', '13-sky-relay', '14-night-pursuit', '15-match-point'];
    music.attach(context);
    for (const [index, name] of names.entries()) {
      const first = 21 + index * 2;
      music.selectLevel(first);
      await vi.waitFor(() => expect(createBufferSource).toHaveBeenCalledTimes(index + 1));
      expect(fetchTrack.mock.calls[index][0]).toContain(`/music/${name}.mp3`);
      const node = createBufferSource.mock.results[index].value;
      music.selectLevel(first + 1);
      music.selectLevel(first + 1);
      expect(node.start).toHaveBeenCalledOnce();
      expect(node.stop).not.toHaveBeenCalled();
      expect(fetchTrack).toHaveBeenCalledTimes(index + 1);
    }
    music.selectLevel(null);
    expect(createBufferSource.mock.results[4].value.stop).toHaveBeenCalledOnce();
  });

  it('慢速网络下同组保留请求，静音后只加载最新选中的一组', async () => {
    const { music, context, fetchTrack, decodeAudioData, createBufferSource } = fixture();
    let finish!: (buffer: object) => void;
    decodeAudioData.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
    music.attach(context);
    music.selectLevel(27);
    await vi.waitFor(() => expect(decodeAudioData).toHaveBeenCalledOnce());
    music.selectLevel(28);
    expect(fetchTrack.mock.calls[0][1].signal.aborted).toBe(false);
    music.setMuted(true);
    expect(fetchTrack.mock.calls[0][1].signal.aborted).toBe(true);
    music.selectLevel(29);
    music.selectLevel(30);
    finish({ duration: 60 });
    await Promise.resolve();
    expect(fetchTrack).toHaveBeenCalledOnce();
    expect(createBufferSource).not.toHaveBeenCalled();
    music.setMuted(false);
    await vi.waitFor(() => expect(createBufferSource).toHaveBeenCalledOnce());
    expect(fetchTrack.mock.calls[1][0]).toContain('/music/15-match-point.mp3');
  });

  it('影市每两关共享一首，进入下一组才切曲', async () => {
    const { music, context, fetchTrack, createBufferSource } = fixture();
    music.attach(context);
    const names = ['06-starlit-chord', '03-mirror-tide', '18-dream-shuttle', '19-midnight-feather', '20-two-crowns'];
    for (const [index, name] of names.entries()) {
      music.selectLevel(31 + index * 2);
      await vi.waitFor(() => expect(createBufferSource).toHaveBeenCalledTimes(index + 1));
      music.selectLevel(32 + index * 2);
      expect(fetchTrack).toHaveBeenCalledTimes(index + 1);
      expect(files).toContain(`../src/audio/music/${name}.mp3`);
      expect(fetchTrack.mock.calls[index][0]).toContain('/music/' + name + '.mp3');
      expect(createBufferSource.mock.results[index].value.stop).not.toHaveBeenCalled();
    }
  });

  it('星盘番外保留原曲，与同编号的时间剧场分开播放', async () => {
    const { music, context, fetchTrack, createBufferSource } = fixture();
    music.attach(context);
    music.selectLevel('orbit');
    await vi.waitFor(() => expect(createBufferSource).toHaveBeenCalledOnce());
    music.selectLevel('orbit');
    expect(fetchTrack).toHaveBeenCalledOnce();
    expect(fetchTrack.mock.calls[0][0]).toContain('/music/06-starlit-chord.mp3');
    expect(files).toContain('../src/audio/music/06-starlit-chord.mp3');
    music.selectLevel(11);
    music.selectLevel(12);
    await vi.waitFor(() => expect(createBufferSource).toHaveBeenCalledTimes(2));
    expect(fetchTrack.mock.calls[1][0]).toContain('/music/06-first-echo.mp3');
    expect(createBufferSource.mock.results[0].value.stop).toHaveBeenCalledOnce();
  });

  it('静音时不加载音乐，播放中静音和恢复不会重启曲目', async () => {
    const { music, context, fetchTrack, gain, createBufferSource } = fixture();
    music.attach(context);
    music.setMuted(true);
    music.selectLevel(9);
    expect(fetchTrack).not.toHaveBeenCalled();
    music.setMuted(false);
    await vi.waitFor(() => expect(createBufferSource).toHaveBeenCalledOnce());
    music.setMuted(true);
    expect(gain.setTargetAtTime.mock.lastCall?.[0]).toBe(0);
    music.setMuted(false);
    expect(gain.setTargetAtTime.mock.lastCall?.[0]).toBeGreaterThan(0);
    expect(fetchTrack).toHaveBeenCalledOnce();
    expect(createBufferSource.mock.results[0].value.stop).not.toHaveBeenCalled();
  });

  it('选关或退出时，即使旧曲目后来才解码完成也不播放', async () => {
    const { music, context, fetchTrack, decodeAudioData, createBufferSource } = fixture();
    let finish!: (buffer: object) => void;
    decodeAudioData.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
    music.attach(context);
    music.selectLevel(1);
    await vi.waitFor(() => expect(decodeAudioData).toHaveBeenCalledOnce());
    music.selectLevel(4);
    expect(fetchTrack.mock.calls[0][1].signal.aborted).toBe(true);
    await vi.waitFor(() => expect(createBufferSource).toHaveBeenCalledOnce());
    music.selectLevel(null);
    finish({ duration: 60 });
    await Promise.resolve();
    expect(createBufferSource).toHaveBeenCalledOnce();
  });

  it('下载失败后切换音乐开关可以重新加载', async () => {
    const { music, context, fetchTrack, createBufferSource } = fixture();
    fetchTrack.mockRejectedValueOnce(new Error('offline'));
    music.attach(context);
    music.selectLevel(8);
    await Promise.resolve();
    expect(createBufferSource).not.toHaveBeenCalled();
    music.setMuted(true);
    music.setMuted(false);
    await vi.waitFor(() => expect(createBufferSource).toHaveBeenCalledOnce());
    expect(fetchTrack).toHaveBeenCalledTimes(2);
  });
});
