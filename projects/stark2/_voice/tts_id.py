"""Run the library's edge-tts wrapper with the session proxy's CA bundle (edge-tts pins certifi's bundle).
usage: python tts_id.py lines.json out_dir [tts_zh.py flags]"""
import os, sys, runpy, certifi
CA = '/root/.ccr/ca-bundle.crt'
if os.path.exists(CA): certifi.where = lambda: CA
LIB = os.environ.get('LIB', '/home/user/lemomo-ai/lemo-opuscar')
sys.argv = [os.path.join(LIB, 'core/tts/tts_zh.py')] + sys.argv[1:]
runpy.run_path(sys.argv[0], run_name='__main__')
