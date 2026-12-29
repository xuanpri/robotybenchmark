set -eu
export PATH="$HOME/miniconda3/envs/opsd/bin:$PATH"
python revision24/promote.py
python motion.py 20 28 >revision24/motion3.log
python validate.py >revision24/validate3.log
python portable/build.py >revision24/build3.log
mkdir -p revision24/release
cp ../atlas52-local.zip revision24/release/
(cd phaseC; sha256sum ../jobs.json >manifest.sha256)
python phaseA/recheck.py >revision24/recheck3.log
python phaseA/report.py
python phaseB/audit.py >phaseB/check.log
python phaseB/publish.py
python gallery.py
