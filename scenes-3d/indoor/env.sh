export LD_LIBRARY_PATH="$PWD/libs/usr/lib/x86_64-linux-gnu:${LD_LIBRARY_PATH:-}"
export PYTHONPATH="$PWD/../upstream/miniworld"
export PYGLET_HEADLESS=true LIBGL_ALWAYS_SOFTWARE=1 LP_NUM_THREADS=4
