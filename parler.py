# Fait entendre une phrase enregistrée au micro du téléphone imité, par la porte de commande de l'émulateur (emulator_controller.proto).
# (les deux fichiers emulator_controller_pb2* sont fabriqués avant, par essai-android.yml)
import glob, os, sys, time, wave
sys.path.insert(0, '.')
import grpc, emulator_controller_pb2 as p, emulator_controller_pb2_grpc as g
ini = dict(l.strip().split('=', 1) for l in open(sorted(glob.glob(f'/run/user/{os.getuid()}/avd/running/pid_*.ini'))[-1]) if '=' in l)
w = wave.open(sys.argv[1]); f = p.AudioFormat(samplingRate=w.getframerate(), channels=p.AudioFormat.Mono, format=p.AudioFormat.AUD_FMT_S16)
def sons():
    for _ in range(3):
        w.rewind()
        while d := w.readframes(w.getframerate() // 10): yield p.AudioPacket(format=f, timestamp=int(time.time() * 1e6), audio=d)
        for _ in range(15): yield p.AudioPacket(format=f, timestamp=int(time.time() * 1e6), audio=b'\0' * (w.getframerate() // 5))
t = ini.get('grpc.token'); g_ = g.EmulatorControllerStub(grpc.insecure_channel(f"localhost:{ini['grpc.port']}"))
try: g_.injectAudio(sons(), metadata=[('authorization', f'Bearer {t}')] if t else None, timeout=35)
except grpc.RpcError as x: sys.exit(f'{x.code()} {x.details()}')
print(f'phrase envoyée au micro ({w.getnframes() / w.getframerate():.1f} s)')
