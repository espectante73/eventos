// Encoge un vídeo para el álbum (v128): 720p, H.264, sin datos de lugar ni
// de cámara, y listo para verse mientras se baja. El original no se toca.
//   swift scripts/encoger-video.swift original.mov salida.mp4 2750000
// El último número, los bits por segundo: con 2.750.000, 25 s son unos 9 MB
// (el cajón admite 12).
import AVFoundation
let a = CommandLine.arguments; let src = AVURLAsset(url: URL(fileURLWithPath: a[1])); let out = URL(fileURLWithPath: a[2]); let bps = Int(a[3])!
try? FileManager.default.removeItem(at: out)
let v = src.tracks(withMediaType: .video)[0], s = src.tracks(withMediaType: .audio).first
let r = try! AVAssetReader(asset: src), w = try! AVAssetWriter(outputURL: out, fileType: .mp4); w.shouldOptimizeForNetworkUse = true
let z = v.naturalSize, k = 720 / min(z.width, z.height); let W = Int((z.width * k / 2).rounded()) * 2, H = Int((z.height * k / 2).rounded()) * 2
let ro = AVAssetReaderTrackOutput(track: v, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange]); r.add(ro)
let wi = AVAssetWriterInput(mediaType: .video, outputSettings: [AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: W, AVVideoHeightKey: H, AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: bps, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel, AVVideoH264EntropyModeKey: AVVideoH264EntropyModeCABAC, AVVideoMaxKeyFrameIntervalKey: 90]])
wi.transform = v.preferredTransform; wi.expectsMediaDataInRealTime = false; w.add(wi)
var pares: [(AVAssetReaderOutput, AVAssetWriterInput)] = [(ro, wi)]
if let s { let o = AVAssetReaderTrackOutput(track: s, outputSettings: [AVFormatIDKey: kAudioFormatLinearPCM]); r.add(o); let i = AVAssetWriterInput(mediaType: .audio, outputSettings: [AVFormatIDKey: kAudioFormatMPEG4AAC, AVNumberOfChannelsKey: 2, AVSampleRateKey: 48000, AVEncoderBitRateKey: 128000]); i.expectsMediaDataInRealTime = false; w.add(i); pares.append((o, i)) }
r.startReading(); w.startWriting(); w.startSession(atSourceTime: .zero)
let g = DispatchGroup()
for (n, (o, i)) in pares.enumerated() { g.enter(); var fin = false; i.requestMediaDataWhenReady(on: DispatchQueue(label: "q\(n)")) { while i.isReadyForMoreMediaData && !fin { if let b = o.copyNextSampleBuffer() { i.append(b) } else { fin = true; i.markAsFinished(); g.leave() } } } }
g.wait(); let f = DispatchSemaphore(value: 0); w.finishWriting { f.signal() }; f.wait()
print(W, H, w.status == .completed ? "ok" : "MAL \(String(describing: w.error))", r.status.rawValue)
