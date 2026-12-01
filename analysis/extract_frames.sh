#!/usr/bin/env bash
set -euo pipefail
V="${1:?video}"; OUT="${2:?outdir}"; IV="${3:-3}"; TH="${4:-0.3}"
mkdir -p "$OUT/frames" "$OUT/cuts"
ffprobe -v error -show_entries format=duration,size:stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate,channels -of default=nw=1 "$V" > "$OUT/probe.txt"
ffmpeg -v error -y -i "$V" -vf "fps=1/$IV" "$OUT/frames/tmp_%04d.png"
i=0; for f in "$OUT"/frames/tmp_*.png; do mv "$f" "$OUT/frames/t_$(printf '%04d' $((i*IV)))s.png"; i=$((i+1)); done
N=$(ls "$OUT"/frames/t_*.png | wc -l); COLS=5; ROWS=$(( (N + COLS - 1) / COLS ))
ffmpeg -v error -y -i "$V" -vf "fps=1/$IV,scale=270:-1,tile=${COLS}x${ROWS}" -frames:v 1 "$OUT/contact_sheet.png"
ffmpeg -v info -i "$V" -vf "select='gt(scene,$TH)',showinfo" -vsync vfr -f null - 2>&1 | grep -o 'pts_time:[0-9.]*' | cut -d: -f2 > "$OUT/cuts.txt" || true
n=0; while read -r t; do [ -z "$t" ] && continue; n=$((n+1))
  ffmpeg -nostdin -v error -y -ss "$t" -i "$V" -frames:v 1 "$OUT/cuts/cut_$(printf '%02d' $n)_${t}.png"
done < "$OUT/cuts.txt"
if ffprobe -v error -select_streams a -show_entries stream=codec_type -of csv=p=0 "$V" | grep -q audio; then
  { echo "== volumedetect"; ffmpeg -i "$V" -af volumedetect -vn -f null - 2>&1 | grep -E 'mean_volume|max_volume'
    echo "== ebur128"; ffmpeg -i "$V" -af ebur128 -vn -f null - 2>&1 | tail -14 | grep -E 'I:|LRA:|Peak:'; } > "$OUT/audio_stats.txt"
  ffmpeg -v error -y -i "$V" -ac 1 -ar 16000 "$OUT/_a.wav"
  python3 -I - "$OUT" <<'PY' || echo "(audio csv skipped)"
import sys, wave, numpy as np
out=sys.argv[1]; w=wave.open(out+'/_a.wav'); x=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).astype(float)/32768
sr=16000; f=np.fft.rfftfreq(sr,1/sr)
with open(out+'/audio_per_second.csv','w') as fh:
    fh.write('sec,rms_db,centroid_hz\n')
    for i in range(len(x)//sr):
        s=x[i*sr:(i+1)*sr]; S=np.abs(np.fft.rfft(s))
        fh.write(f"{i},{20*np.log10(np.sqrt((s**2).mean())+1e-9):.1f},{int((S*f).sum()/(S.sum()+1e-9))}\n")
PY
  rm -f "$OUT/_a.wav"
fi
