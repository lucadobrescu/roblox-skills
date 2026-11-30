#!/bin/sh
# usage: grabp.sh <capture-dir-id> <shot-name>  -> rotates a rolled-camera capture upright into footage/<name>.mp4 and makes a 3-frame strip
caps="${ROBLOX_CAPTURES:-$(cygpath -u "$LOCALAPPDATA" 2>/dev/null || echo "$LOCALAPPDATA")/Roblox/tmp-capture-storage/mcp}"
mkdir -p footage out/frames
src=$(ls "$caps"/$1/*.mp4)
ffmpeg -y -loglevel error -i "$src" -vf transpose=2 -c:v libx264 -crf 14 -preset slow -an footage/$2.mp4
n=$(ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 footage/$2.mp4)
ffmpeg -y -loglevel error -i footage/$2.mp4 -vf "select='eq(n,3)+eq(n,$((n/2)))+eq(n,$((n-3)))',scale=-1:420,tile=3x1" -frames:v 1 out/frames/$2.png
echo "$2: $n frames, $(ffprobe -v error -show_entries stream=width,height -of csv=p=0 footage/$2.mp4)"
