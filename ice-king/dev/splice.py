"""Splice re-rendered segments (out/seg/s_<start>.mp4) into a base render, frame-exact; remux master audio."""
import subprocess, sys, glob, json
base, out = sys.argv[1], sys.argv[2]
def nframes(f): return int(json.loads(subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v', '-show_entries', 'stream=nb_read_frames', '-of', 'json', f], capture_output=True, text=True).stdout)['streams'][0]['nb_read_frames'])
segs = sorted(((round(float(f.split('s_')[1][:-4]) * 30), f) for f in glob.glob('out/seg/s_*.mp4')))
N = nframes(base); inputs = ['-i', base]; parts = []; cur = 0; fc = []
for k, (f0, f) in enumerate(segs, 1):
    n = nframes(f); inputs += ['-i', f]
    fc.append(f'[0:v]trim=start_frame={cur}:end_frame={f0},setpts=PTS-STARTPTS[b{k}]'); parts.append(f'[b{k}]')
    fc.append(f'[{k}:v]trim=start_frame=0:end_frame={n},setpts=PTS-STARTPTS[s{k}]'); parts.append(f'[s{k}]')
    print('segment', f, 'frames', f0, '..', f0 + n); cur = f0 + n
fc.append(f'[0:v]trim=start_frame={cur}:end_frame={N},setpts=PTS-STARTPTS[bz]'); parts.append('[bz]')
fc.append(''.join(parts) + f'concat=n={len(parts)}:v=1:a=0[v]')
cmd = ['ffmpeg', '-v', 'error', '-y', *inputs, '-i', 'audio/mix.wav', '-filter_complex', ';'.join(fc), '-map', '[v]', '-map', f'{len(segs) + 1}:a', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-shortest', out]
subprocess.run(cmd, check=True); print('frames out', nframes(out))
