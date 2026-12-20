import React from 'react';
import { Music, Play, FileAudio, Headphones, Mic, ShieldCheck, ArrowUp, Youtube, Video } from 'lucide-react';

const stepCards = [
  {
    title: 'Select the section',
    body: 'Drag across the waveform to highlight the passage you want to work on — a solo, a sentence, or a single bar.',
  },
  {
    title: 'Set A/B loop points',
    body: 'Fine-tune the start (A) and end (B) markers until the loop feels seamless, down to a fraction of a second.',
  },
  {
    title: 'Play and repeat',
    body: 'Press play and let the passage repeat. Adjust speed or repeat count while you practice along.',
  },
];

const faqs = [
  {
    q: 'How do I set the loop points?',
    a: 'Drag the A and B markers on the waveform to mark the start and end of your loop. You can nudge either marker for frame-accurate precision, and the loop plays instantly.',
  },
  {
    q: 'Do I need to upload my files?',
    a: 'No. The tool runs entirely in your browser — your audio or video file never leaves your device. There is nothing to upload to a server and no account required.',
  },
  {
    q: 'Is the tool free?',
    a: 'Yes, the core looping features are free to use. If you need more, paid plan details are shown below.',
  },
  {
    q: 'What is a repeater?',
    a: 'A repeater is a tool that plays a chosen section of a file over and over. On this site, the audio repeater loops passages of MP3, WAV and other audio files, while the video repeater and YouTube looper do the same for video clips — all with precise A/B loop points.',
  },
  {
    q: 'Can I use the repeater for video as well as audio?',
    a: 'Yes. Use the audio repeater above for MP3, WAV, M4A, AAC and OGG files, or open the video repeater for MP4, WebM, MOV and M4V clips. Both work the same way: set A, set B, and the section repeats.',
  },
  {
    q: 'Does the repeater work without installing anything?',
    a: 'Yes. The repeater runs entirely in your browser — nothing to download or install, no account needed, and every file is processed locally on your device.',
  },
  {
    q: 'Which file formats does the repeater support?',
    a: 'For audio: MP3, WAV, M4A, AAC and OGG. For video: MP4, WebM, MOV and M4V. If your browser can play it, the repeater can loop it.',
  },
  {
    q: 'Can I repeat a section more than once?',
    a: 'Yes. Choose a repeat count of 1x, 5x, 10x or let it loop infinitely until you press stop, at any speed from 0.5x to 2x.',
  },
];

export default function LandingSections() {
  const faqId = (i) => `landing-faq-${i}`;

  const scrollToTool = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="landing-sections">
      {/* H1 下的一句工具提示 */}
      <p className="text-center text-body-md text-on-surface-variant mb-lg px-gutter">
        首屏即站内复读工具：粘贴链接或上传文件，设 A/B 点循环区间、0.5x–2x 变速、波形拖拽调边界，浏览器内完成。
      </p>
      {/* 第一屏：拖入音频，出现波形与循环点 */}
      <section className="mb-xl">
        <div className="signature-bg border border-outline-variant rounded-xl p-lg md:p-xl text-center">
          <h2 className="font-headline-md text-headline-md text-on-surface mb-md">Drop in audio, see the waveform, start looping</h2>
          <p className="max-w-2xl mx-auto text-body-lg text-on-surface-variant">
            Drag an audio file onto the tool above and the waveform appears instantly with A/B loop points ready to place.
            Our free <strong>audio looper</strong> works right in this page — no install, no upload.
          </p>
        </div>
      </section>

      {/* repeater 是什么：一句话定义 */}
      <section className="mb-xl">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="font-headline-md text-headline-md text-on-surface mb-md">What is a repeater?</h2>
          <p className="text-body-lg text-on-surface-variant">
            On this site, a <strong>repeater</strong> is a browser tool that plays the section of an audio or video file you choose over and over —
            the <strong>audio repeater</strong> above loops music, speech and dictation files, and our <strong>video repeater</strong> does the same for video clips.
          </p>
        </div>
      </section>

      {/* 直接答案：什么是音频复读器、这里能做什么 */}
      <section className="mb-xl">
        <div className="max-w-3xl mx-auto">
          <h2 className="font-headline-md text-headline-md text-on-surface mb-md">What is an audio repeater — and what can you do here?</h2>
          <p className="text-body-lg text-on-surface-variant mb-sm">
            An audio repeater (also called an audio looper or A/B repeater) plays the passage you mark over and over. This page is that tool: upload an audio file or paste a link, drag the A and B points on the waveform, and the exact section repeats as many times as you want — an audio repeater online that runs entirely in your browser.
          </p>
          <p className="text-body-lg text-on-surface-variant">
            Use it as an <strong>audio looper online</strong> for music practice, language shadowing and dictation, and when you <strong>repeat online</strong> video or audio from YouTube with the same A/B controls. Looking for an ab repeater online with loop counts and speed control? You are already on it.
          </p>
        </div>
      </section>

      {/* 先给答案：怎么循环一段音频（三步） */}
      <section className="mb-xl">
        <div className="max-w-3xl mx-auto">
          <h2 className="font-headline-md text-headline-md text-on-surface mb-md">First, the answer: how to loop a section of audio (three steps)</h2>
          <p className="text-body-lg text-on-surface-variant">
            1. Paste a link or upload a file into the tool at the top of this page. 2. Set marker A at the start of the passage and marker B at the end — drag them on the waveform or press Set while it plays. 3. Pick a repeat count (1x, 5x, 10x or infinite) and a speed from 0.5x to 2x, then press play. That is the whole workflow of this audio repeater online.
          </p>
        </div>
      </section>

      {/* 三步复读：粘贴或上传、设 A/B、选循环次数与速度 */}
      <section className="mb-xl">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-lg text-center">Three-step repeat: paste or upload, set A/B, choose count and speed</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-md">
          <div className="p-md bg-surface border border-outline-variant rounded-xl">
            <p className="font-label-md text-label-md text-on-surface mb-xs">1. Paste or upload</p>
            <p className="text-body-md text-on-surface-variant">Drop an MP3, WAV, M4A, AAC or OGG file on the tool above, or paste a YouTube link on the matching repeater page.</p>
          </div>
          <div className="p-md bg-surface border border-outline-variant rounded-xl">
            <p className="font-label-md text-label-md text-on-surface mb-xs">2. Set A/B</p>
            <p className="text-body-md text-on-surface-variant">Drag the A and B loop points on the waveform, or press Set at the start and end of the passage for frame-accurate bounds.</p>
          </div>
          <div className="p-md bg-surface border border-outline-variant rounded-xl">
            <p className="font-label-md text-label-md text-on-surface mb-xs">3. Count &amp; speed</p>
            <p className="text-body-md text-on-surface-variant">Choose how many times the section repeats and the speed from 0.5x to 2x, then press play and practice along.</p>
          </div>
        </div>
      </section>

      {/* 两个可核对算例 */}
      <section className="mb-xl">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-lg text-center">Two checked examples you can verify</h2>
        <div className="max-w-3xl mx-auto space-y-md">
          <div className="p-md bg-surface border border-outline-variant rounded-xl flex items-start gap-md">
            <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0">
              <Play className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="font-label-md text-label-md text-on-surface mb-xs">Loop an interview answer: 00:41.2 to 00:44.6</p>
              <p className="text-body-md text-on-surface-variant">\                Set A at <strong>00:41.2</strong> and B at <strong>00:44.6</strong> — exactly 3.4 seconds of one sentence. At 1x with a repeat count of 10, the audio repeater plays those 3.4 seconds ten times in a row (about 34 seconds total), so you can transcribe or shadow the sentence without touching the scrubber.
              </p>
            </div>
          </div>
          <div className="p-md bg-surface border border-outline-variant rounded-xl flex items-start gap-md">
            <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0">
              <Play className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="font-label-md text-label-md text-on-surface mb-xs">Loop a chorus 8 times: 3:20 to 3:45 ≈ 3 minutes 20 seconds</p>
              <p className="text-body-md text-on-surface-variant">\                Set A at <strong>3:20</strong> and B at <strong>3:45</strong> — a 25-second passage. 25 s × 8 passes = 200 s, so looping it 8 times at 1x takes <strong>3 minutes 20 seconds</strong> of playback (and proportionally longer at 0.75x). Check the loop counter on the tool as it runs to confirm the count.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* A-B 复读操作步骤（音乐练习/语言跟读各一例） */}
      <section className="mb-xl">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-lg text-center">A-B repeat, step by step</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-md max-w-3xl mx-auto">
          <div className="p-md bg-surface border border-outline-variant rounded-xl">
            <p className="font-label-md text-label-md text-on-surface mb-xs">Music practice example</p>
            <p className="text-body-md text-on-surface-variant">Load your practice track, play until the difficult bar starts, press A; when the bar ends, press B. Set the count to 10 and the speed to 0.75x, then play along — the ab repeater keeps the loop tight while your hands catch up.</p>
          </div>
          <div className="p-md bg-surface border border-outline-variant rounded-xl">
            <p className="font-label-md text-label-md text-on-surface mb-xs">Language shadowing example</p>
            <p className="text-body-md text-on-surface-variant">Paste or upload the listening file, mark A/B around one sentence, set the count to 5 at 1x. Repeat each pass aloud, then drop the speed to 0.5x–2x as needed and raise it again until the sentence feels automatic.</p>
          </div>
        </div>
      </section>

      {/* 变速与变调 */}
      <section className="mb-xl">
        <div className="max-w-3xl mx-auto">
          <h2 className="font-headline-md text-headline-md text-on-surface mb-md">Speed without pitch change: 0.5x–2x</h2>
          <p className="text-body-lg text-on-surface-variant">
            The speed control in this audio repeater online runs from 0.5x to 2x and keeps the pitch unchanged: slow a guitar solo to 0.5x or 0.75x to hear every note, or speed a lecture to 1.5x–2x for review — the loop points and repeat count stay exactly where you set them.
          </p>
        </div>
      </section>

      {/* 常见用途 */}
      <section className="mb-xl">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-lg text-center">Common uses: instrument practice, language, dictation</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-md">
          <div className="p-md bg-surface border border-outline-variant rounded-xl">
            <p className="font-label-md text-label-md text-on-surface mb-xs">Practicing an instrument</p>
            <p className="text-body-md text-on-surface-variant">Loop a single bar or phrase, slow it down without changing pitch, and repeat until it is automatic.</p>
          </div>
          <div className="p-md bg-surface border border-outline-variant rounded-xl">
            <p className="font-label-md text-label-md text-on-surface mb-xs">Language learning</p>
            <p className="text-body-md text-on-surface-variant">Repeat one sentence at a time and shadow the speaker until rhythm and pronunciation feel natural.</p>
          </div>
          <div className="p-md bg-surface border border-outline-variant rounded-xl">
            <p className="font-label-md text-label-md text-on-surface mb-xs">Dictation</p>
            <p className="text-body-md text-on-surface-variant">Replay short segments on a loop while typing, so your hands never leave the keyboard.</p>
          </div>
        </div>
      </section>

      {/* 同站三合一 */}
      <section className="mb-xl">
        <div className="max-w-3xl mx-auto">
          <h2 className="font-headline-md text-headline-md text-on-surface mb-md">One site, three tools: audio + video files + YouTube links</h2>
          <p className="text-body-lg text-on-surface-variant">
            The audio repeater on this page loops audio files; the <a href="/video" className="text-primary hover:underline">video repeater</a> loops MP4, WebM, MOV and M4V clips with frame-by-frame control; and the <a href="/youtube" className="text-primary hover:underline">YouTube looper</a> repeats any section of a YouTube link — same A/B points, same speed and count controls, no extension.
          </p>
        </div>
      </section>

      {/* 与竞品的差别 */}
      <section className="mb-xl">
        <div className="max-w-3xl mx-auto">
          <h2 className="font-headline-md text-headline-md text-on-surface mb-md">How this audio repeater differs from competitors</h2>
          <p className="text-body-lg text-on-surface-variant">
            No login and no account, no file size limit imposed by us, audio files plus video files plus YouTube links in one place (a true three-in-one), and no pop-ups interrupting your practice. Everything runs locally in your browser, so repeat online sessions stay private and instant.
          </p>
        </div>
      </section>

      {/* FAQ：能循环 YouTube 吗 / 能导出吗 / 免费吗 */}
      <section className="max-w-3xl mx-auto mb-xl">
        <h2 className="font-headline-md text-headline-md text-on-surface text-center mb-lg">Quick answers</h2>
        <div className="space-y-md">
          <details className="border border-outline-variant rounded-xl p-md group">
            <summary className="cursor-pointer font-label-md text-label-md text-on-surface list-none flex justify-between items-center">
              Can I loop a YouTube video?
              <span className="text-on-surface-variant transition-transform group-open:rotate-180">▾</span>
            </summary>
            <p className="mt-sm text-body-md text-on-surface-variant">Yes. Paste the YouTube link into our <a href="/youtube" className="text-primary hover:underline">YouTube looper</a>, set A/B on the timeline, and repeat any section — no download or extension needed.</p>
          </details>
          <details className="border border-outline-variant rounded-xl p-md group">
            <summary className="cursor-pointer font-label-md text-label-md text-on-surface list-none flex justify-between items-center">
              Can I export the looped audio?
              <span className="text-on-surface-variant transition-transform group-open:rotate-180">▾</span>
            </summary>
            <p className="mt-sm text-body-md text-on-surface-variant">The tool is a player, not an editor: it loops and replays passages in real time in your browser and does not render or export a new audio file. Your original file stays untouched on your device.</p>
          </details>
          <details className="border border-outline-variant rounded-xl p-md group">
            <summary className="cursor-pointer font-label-md text-label-md text-on-surface list-none flex justify-between items-center">
              Is it free?
              <span className="text-on-surface-variant transition-transform group-open:rotate-180">▾</span>
            </summary>
            <p className="mt-sm text-body-md text-on-surface-variant">Yes — the audio repeater online, the video repeater and the YouTube looper are all free to use, with no login, no install and no upload to a server.</p>
          </details>
        </div>
      </section>

      {/* 回到工具：设定你的第一个 A/B 循环 */}
      <section className="mb-xl text-center">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-sm">Back to the tool: set your first A/B loop</h2>
        <p className="max-w-2xl mx-auto text-body-md text-on-surface-variant mb-md px-gutter">
          Paste a link or upload a file, mark A and B, choose a count and speed — your first loop takes about ten seconds.
        </p>
        <button
          onClick={scrollToTool}
          className="inline-flex items-center gap-2 px-md py-sm bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:opacity-90 transition-opacity"
        >
          <ArrowUp className="w-4 h-4" />
          Back to the tool
        </button>
      </section>

      {/* 实际例子：20 秒片段循环 3 次 */}
      <section className="mb-xl">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-lg text-center">Checked example: a 10-second clip repeated 5 times = 50 seconds</h2>
        <div className="max-w-3xl mx-auto p-md bg-surface border border-outline-variant rounded-xl flex items-start gap-md">
          <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0">
            <Play className="w-6 h-6 text-primary" />
          </div>
          <div>
            <p className="font-label-md text-label-md text-on-surface mb-xs">How a 10-second loop works in practice</p>
            <p className="text-body-md text-on-surface-variant">
              Suppose a guitar phrase in your track runs from 00:31.0 to 00:41.0 — exactly 10 seconds. Load the file, set marker A at 00:31.0
              and marker B at 00:41.0, choose a repeat count of 5, and press play. The repeater plays those 10 seconds, jumps back to A, and
              plays the phrase again — five times in total, 50 seconds of seamless practice — then stops. Want it slower? Drop the speed to 0.75x
              and run the same 10-second loop 5 more times without changing the pitch.
              If you are working with a video file instead of audio, our <a href="/video" className="text-primary hover:underline">video repeater</a> lets you loop any section of a clip the same way.
            </p>
          </div>
        </div>
      </section>

      {/* 三种用法入口：音频 / YouTube / 视频 */}
      <section className="mb-xl">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-lg text-center">One repeater, three ways to loop</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-md">
          <a href="#tool" className="p-md bg-surface border border-outline-variant rounded-xl flex items-start gap-md hover:border-primary-container transition-colors">
            <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0">
              <Music className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="font-label-md text-label-md text-on-surface mb-xs">Audio repeater</p>
              <p className="text-body-md text-on-surface-variant">Loop any section of an MP3, WAV or other audio file right here on this page — for music practice, dictation and language learning.</p>
            </div>
          </a>
          <a href="/youtube" className="p-md bg-surface border border-outline-variant rounded-xl flex items-start gap-md hover:border-primary-container transition-colors">
            <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0">
              <Youtube className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="font-label-md text-label-md text-on-surface mb-xs">YouTube looper</p>
              <p className="text-body-md text-on-surface-variant">Paste a YouTube link and repeat any part of the video — lectures, solos, choreography — without installing an extension.</p>
            </div>
          </a>
          <a href="/video" className="p-md bg-surface border border-outline-variant rounded-xl flex items-start gap-md hover:border-primary-container transition-colors">
            <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0">
              <Video className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="font-label-md text-label-md text-on-surface mb-xs">Video repeater</p>
              <p className="text-body-md text-on-surface-variant">Load an MP4 or WebM clip and loop any section — dance steps, sports moves, tutorial demos — with frame-by-frame control.</p>
            </div>
          </a>
        </div>\        <p className="text-center mt-md text-body-md text-on-surface-variant">
          Every repeater on this site is <strong>free</strong>, needs <strong>no install or account</strong>, and processes your files <strong>locally in the browser</strong> — nothing is uploaded to a server.
        </p>
        <p className="text-center mt-md text-body-md text-on-surface-variant">
          Need to repeat a segment of a YouTube video? Our <a href="/youtube" className="text-primary hover:underline">youtube repeater</a> loops any part of a video right in your browser.
        </p>
      </section>

      {/* Repeater vs. looping 对比 */}
      <section className="mb-xl">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-lg text-center">Repeater vs. looping</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-md max-w-3xl mx-auto">
          <div className="p-md bg-surface border border-outline-variant rounded-xl">
            <p className="font-label-md text-label-md text-on-surface mb-xs">Looping the whole file</p>
            <p className="text-body-md text-on-surface-variant">A standard player loop replays the entire track from start to finish. Fine for background listening, useless for drilling one tricky bar.</p>
          </div>
          <div className="p-md bg-surface border border-outline-variant rounded-xl">
            <p className="font-label-md text-label-md text-on-surface mb-xs">A repeater with A/B points</p>
            <p className="text-body-md text-on-surface-variant">A repeater plays only the section you mark, for the exact count you choose, at any speed from 0.5x to 2x — so you can drill a single phrase until it is automatic.</p>
          </div>
        </div>
      </section>

      {/* Steps: paste / set start & end / count & speed */}
      <section className="mb-xl">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-lg text-center">Repeat any section in three steps</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-md">
          <div className="p-md bg-surface border border-outline-variant rounded-xl">
            <p className="font-label-md text-label-md text-on-surface mb-xs">1. Paste your file or link</p>
            <p className="text-body-md text-on-surface-variant">Drop an MP3, WAV, M4A, AAC or OGG file onto the tool above, or paste a link on the matching repeater page.</p>
          </div>
          <div className="p-md bg-surface border border-outline-variant rounded-xl">
            <p className="font-label-md text-label-md text-on-surface mb-xs">2. Set start &amp; end</p>
            <p className="text-body-md text-on-surface-variant">Set marker A at the start of the passage and marker B at the end. Nudge them for frame-accurate precision.</p>
          </div>
          <div className="p-md bg-surface border border-outline-variant rounded-xl">
            <p className="font-label-md text-label-md text-on-surface mb-xs">3. Choose count &amp; speed</p>
            <p className="text-body-md text-on-surface-variant">Pick a repeat count — 1x, 5x, 10x or infinite — and any speed from 0.5x to 2x, then press play.</p>
          </div>
        </div>
      </section>

      <p className="text-center mb-xl text-body-md text-on-surface-variant px-gutter">
        Practicing an instrument? Our <a href="/audio-repeater-for-music-practice" className="text-primary hover:underline">music practice looper</a> guide shows a full three-step practice routine.
      </p>

      {/* 三步循环一段音频 */}
      <section className="mb-xl">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-lg text-center">Loop a section of a song in three steps</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-md">
          {stepCards.map((step, i) => (
            <div key={step.title} className="p-md bg-surface border border-outline-variant rounded-xl flex items-start gap-md hover:border-primary-container transition-colors">
              <span className="flex-shrink-0 w-8 h-8 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center font-bold text-sm">{i + 1}</span>
              <div>
                <p className="font-label-md text-label-md text-on-surface mb-xs">{step.title}</p>
                <p className="text-body-md text-on-surface-variant">{step.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 音乐练习 */}
      <section className="mb-xl">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-lg text-center">Music practice with a precise audio looper</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-md max-w-3xl mx-auto">
          <div className="p-md bg-surface border border-outline-variant rounded-xl flex items-start gap-md">
            <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0">
              <Music className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="font-label-md text-label-md text-on-surface mb-xs">Master difficult passages</p>
              <p className="text-body-md text-on-surface-variant">Loop a section of a song — a guitar solo, a piano run, a drum fill — and slow it down without changing pitch until your hands catch up.</p>
            </div>
          </div>
          <div className="p-md bg-surface border border-outline-variant rounded-xl flex items-start gap-md">
            <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0">
              <Play className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="font-label-md text-label-md text-on-surface mb-xs">Repeat MP3 practice tracks</p>
              <p className="text-body-md text-on-surface-variant">Load a track and repeat mp3 sections on demand. Set a repeat count or loop infinitely while you play along.</p>
            </div>
          </div>
        </div>
        <p className="text-center mt-md">
          <a href="https://repeater.online/pages/audio-repeater-for-music-practice.html" className="font-label-md text-label-md text-primary hover:underline">
            Read the full music practice looper guide
          </a>
          <span className="text-on-surface-variant mx-xs">&middot;</span>
          <a href="/youtube" className="font-label-md text-label-md text-primary hover:underline">
            Read the full YouTube repeater guide
          </a>
        </p>
      </section>

      {/* 语言学习 */}
      <section className="mb-xl">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-lg text-center">Language learning through repetition</h2>
        <div className="p-md bg-surface border border-outline-variant rounded-xl max-w-3xl mx-auto flex items-start gap-md">
          <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0">
            <Headphones className="w-6 h-6 text-primary" />
          </div>
          <div>
            <p className="font-label-md text-label-md text-on-surface mb-xs">Loop sentences until they stick</p>
            <p className="text-body-md text-on-surface-variant">
              When you repeat audio online for intensive listening, you can loop a single sentence, slow it down, and shadow the speaker until the rhythm and pronunciation feel natural.
              It is a simple, proven way to train your ear for any language. See our full <a href="/language-learning" className="text-primary hover:underline">language learning</a> guide for a step-by-step routine.
            </p>
          </div>
        </div>
      </section>

      {/* 听写与转录 */}
      <section className="mb-xl">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-lg text-center">Dictation and transcription</h2>
        <div className="p-md bg-surface border border-outline-variant rounded-xl max-w-3xl mx-auto flex items-start gap-md">
          <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0">
            <Mic className="w-6 h-6 text-primary" />
          </div>
          <div>
            <p className="font-label-md text-label-md text-on-surface mb-xs">Catch every word</p>
            <p className="text-body-md text-on-surface-variant">
              Transcribers and students use the loop tool to replay short segments while typing — the section repeats seamlessly, so your hands never leave the keyboard.
            </p>
          </div>
        </div>
      </section>

      {/* 支持的格式与隐私 */}
      <section className="mb-xl">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-lg text-center">Supported formats and privacy</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-md max-w-3xl mx-auto">
          <div className="p-md bg-surface border border-outline-variant rounded-xl flex items-start gap-md">
            <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0">
              <FileAudio className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="font-label-md text-label-md text-on-surface mb-xs">Plays what you already have</p>
              <p className="text-body-md text-on-surface-variant">MP3, WAV, M4A, AAC and OGG for audio; MP4, WebM, MOV and M4V for video. If your browser can play it, you can loop audio or video from it.</p>
            </div>
          </div>
          <div className="p-md bg-surface border border-outline-variant rounded-xl flex items-start gap-md">
            <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0">
              <ShieldCheck className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="font-label-md text-label-md text-on-surface mb-xs">Files stay in your browser</p>
              <p className="text-body-md text-on-surface-variant">All processing happens locally on your device. Your files are never uploaded to a server, and nothing is stored after you close the tab.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 常见问题（循环点怎么设 / 要不要上传 / 是否免费） */}
      <section className="max-w-3xl mx-auto mb-xl">
        <h2 className="font-headline-md text-headline-md text-on-surface text-center mb-lg">Common questions about looping audio</h2>
        <div className="space-y-md">
          {faqs.map((faq, i) => (
            <details key={faq.q} className="border border-outline-variant rounded-xl p-md group">
              <summary className="cursor-pointer font-label-md text-label-md text-on-surface list-none flex justify-between items-center">
                {faq.q}
                <span className="text-on-surface-variant transition-transform group-open:rotate-180">▾</span>
              </summary>
              <p id={faqId(i)} className="mt-sm text-body-md text-on-surface-variant">{faq.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* 回到工具：落地 → 使用 → 得到结果 → 紧接着提供付费 */}
      <section className="mb-xl" id="pricing">
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-lg md:p-xl text-center">
          <h2 className="font-headline-md text-headline-md text-on-surface mb-sm">Ready to loop your first section?</h2>
          <p className="max-w-2xl mx-auto text-body-md text-on-surface-variant mb-md">
            You have seen how it works — now load a file, set your A/B points, and get a perfect loop in seconds.
          </p>
          <button
            onClick={scrollToTool}
            className="inline-flex items-center gap-2 px-md py-sm bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:opacity-90 transition-opacity"
          >
            <ArrowUp className="w-4 h-4" />
            Back to the tool
          </button>

          {/* 套餐合同渲染点：此处价格与套餐信息由站点套餐合同渲染，本页不写价格 */}
          {/* data-pricing-contract: placeholder — rendered by the site's pricing contract component */}
          <div data-pricing-contract className="mt-lg" aria-hidden="true"></div>
        </div>
      </section>
    </div>
  );
}
