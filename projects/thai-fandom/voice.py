#!/usr/bin/env python3
"""Skill's voice.py at 48 kHz (VoxCPM2 native rate): voice/*.wav -> build/voice.wav + build/timings.json"""
import sys; sys.dont_write_bytecode = True
from pathlib import Path
P = Path(__file__).resolve().parent
sys.path.insert(0, str(P.parents[1] / ".claude/skills/3d-build-explainer/scripts")); sys.path = [p for p in sys.path if Path(p or ".").resolve() != P]
import voice
voice.SR = 48000
sys.argv = [sys.argv[0], str(P)] + sys.argv[1:]
voice.main()
