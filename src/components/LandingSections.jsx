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

const onlineSteps = [
  {
    title: 'Paste a link or upload a file',
    body: 'Drop an MP3, WAV, M4A, AAC or OGG file onto the tool above, or paste a link on the matching repeater page.',
  },
  {
    title: 'Mark A and B',
    body: 'Set marker A at the start of the passage and marker B at the end — drag the markers or use the Set A / Set B buttons.',
  },
  {
    title: 'Loop it',
    body: 'Choose a repeat count (1x, 5x, 10x or infinite), pick any speed from 0.5x to 2x, and press play.',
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
    a: 'Yes, the looping features are free to use — no sign-up, no watermark, and no popup interruptions while you practice.',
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

const onlineFaqs = [
  {
    q: 'Is the audio repeater really online — do I need to install anything?',
    a: 'No install, no extension, no account. Open this page, drop in a file, and the audio repeater loops it right in your browser.',
  },
  {
    q: 'Is there a file size or length limit?',
    a: 'No artificial limits. The only constraints are your device's memory and browser capabilities — long interviews and full albums work fine.',
  },
  {
    q: 'Does slowing the speed change the pitch?',
    a: 'No. Speeds from 0.5x to 2x keep the original pitch, so vocals and instruments stay in tune at every tempo.',
  },
  {
    q: 'Can I loop YouTube videos too?',
    a: 'Yes. The same site includes a YouTube looper and a video repeater, so audio files, local video clips and YouTube links all repeat with A/B loop points in one place.',
  },
];

export default function LandingSections() {
  const faqId = (i) => `landing-faq-${i}`;
  const onlineFaqId = (i) => `landing-online-faq-${i}`;

  const scrollToTool = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="landing-sections">
      {/* H1 下的一句工具提示 */}
      <p className="text-center text-body-md text-on-surface-variant mb-lg px-gutter">
        首屏即站内复读工具：粘贴链接或上传文件，设 A/B 点循环区间、0.5x–2x 变速、波形拖拽调边界。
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

      {/* 直接回答：什么是音频复读器、这里能做什么 */}
      <section className="mb-xl">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="font-headline-md text-headline-md text-on-surface mb-md">What is an audio repeater?</h2>
          <p className="text-body-lg text-on-surface-variant">
            An <strong>audio repeater</strong> is a browser tool that plays the section of an audio file you choose over and over — set marker A,
            set marker B, and that passage loops for as many counts as you want. Here, it does three things: loops any section of an MP3, WAV,
            M4A, AAC or OGG file with frame-accurate A/B points; slows playback from 0.5x to 2x without changing pitch; and works entirely
            in your browser with no upload, no account and no install. Musicians drill solos, learners shadow sentences, and transcribers
            replay short segments — with the same <strong>audio repeater</strong> on this page.
          </p>
        </div>
      </section>

      {/* 三步复读 */}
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

      {/* 核对过的算例：00:41.2–00:44.6 循环一段采访 */}
      <section className="mb-xl">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-lg text-center">Checked example: looping a 3.4-second interview clip</h2>
        <div className="max-w-3xl mx-auto p-md bg-surface border border-outline-variant rounded-xl flex items-start gap-md">
          <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0">
            <Play className="w-6 h-6 text-primary" />
          </div>
          <div>
            <p className="font-label-md text-label-md text-on-surface mb-xs">A 00:41.2–00:44.6 loop, checked by the numbers</p>
            <p className="text-body-md text-on-surface-variant">
              Suppose an interviewee's key answer runs from 00:41.2 to 00:44.6 — exactly 3.4 seconds. Load the file, set marker A at 00:41.2
              and marker B at 00:44.6, choose a repeat count of 10, and press play. Each pass is 3.4 seconds, so ten passes take 34 seconds
              before the repeater stops — long enough to transcribe the sentence word by word. Want it slower? Drop the speed to 0.5x and the
              same 3.4-second loop stretches to 6.8 seconds per pass without changing the pitch, so every syllable stays audible.
              If you are working with a video file instead of audio, our <a href="/video" className="text-primary hover:underline">video repeater</a> lets you loop any section of a clip the same way.
            </p>
          </div>
        </div>
      </section>

      {/* 变速不变调 */}
      <section className="mb-xl">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-lg text-center">Change the speed, keep the pitch</h2>
        <div className="p-md bg-surface border border-outline-variant rounded-xl max-w-3xl mx-auto flex items-start gap-md">
          <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0">
            <Headphones className="w-6 h-6 text-primary" />
          </div>
          <div>
            <p className="font-label-md text-label-md text-on-surface mb-xs">0.5x to 2x, pitch untouched</p>
            <p className="text-body-md text-on-surface-variant">
              The repeater adjusts playback speed from 0.5x to 2x while preserving the original pitch. A guitar solo at 0.75x stays in tune so
              you can learn every note; a fast speaker at 0.5x stays at their natural voice so you can catch every word. Speed and A/B loop
              points combine freely — slow down exactly the passage you are drilling.
            </p>
          </div>
        </div>
      </section>

      {/* 常见用途 */}
      <section className="mb-xl">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-lg text-center">What people use the audio repeater for</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-md max-w-3xl mx-auto">
          <div className="p-md bg-surface border border-outline-variant rounded-xl flex items-start gap-md">
            <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0">
              <Music className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="font-label-md text-label-md text-on-surface mb-xs">Music practice</p>
              <p className="text-body-md text-on-surface-variant">Loop a guitar solo, a piano run or a drum fill, slow it to 0.75x, and repeat until your hands catch up.</p>
            </div>
          </div>
          <div className="p-md bg-surface border border-outline-variant rounded-xl flex items-start gap-md">
            <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0">
              <Mic className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="font-label-md text-label-md text-on-surface mb-xs">Dictation and transcription</p>
              <p className="text-body-md text-on-surface-variant">Replay a two-second phrase ten times without touching the keyboard, then move to the next segment.</p>
            </div>
          </div>
          <div className="p-md bg-surface border border-outline-variant rounded-xl flex items-start gap-md">
            <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0">
              <Headphones className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="font-label-md text-label-md text-on-surface mb-xs">Language learning</p>
              <p className="text-body-md text-on-surface-variant">Loop one sentence, slow it to 0.5x, and shadow the speaker until the rhythm feels natural — see our <a href="/language-learning" className="text-primary hover:underline">language learning</a> guide.</p>
            </div>
          </div>
          <div className="p-md bg-surface border border-outline-variant rounded-xl flex items-start gap-md">
            <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0">
              <Play className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="font-label-md text-label-md text-on-surface mb-xs">Dance, choreography and sports</p>
              <p className="text-body-md text-on-surface-variant">Repeat the eight bars behind a routine at half speed while you rehearse the moves against the music.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 同站三合一：音频 / YouTube / 视频 */}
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
        </div>
        <p className="text-center mt-md text-body-md text-on-surface-variant">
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

      <p className="text-center mb-xl text-body-md text-on-surface-variant px-gutter">
        Practicing an instrument? Our <a href="/audio-repeater-for-music-practice" className="text-primary hover:underline">music practice looper</a> guide shows a full three-step practice routine.
      </p>

      {/* ===== audio repeater online ===== */}
      <section className="mb-xl">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="font-headline-md text-headline-md text-on-surface mb-md">Audio repeater online: loop any passage in three steps</h2>
          <p className="text-body-lg text-on-surface-variant">
            Yes — this is a working <strong>audio repeater</strong>, right here on the page. In three steps you are looping: (1) paste a link
            or upload a file, (2) set marker A at the start and marker B at the end, (3) pick a repeat count and speed, then press play. The
            <strong> audio repeater online</strong> runs in your browser with no install, no account and no upload to a server — the fastest
            way to repeat online the exact passage you are working on.
          </p>
        </div>
      </section>

      <section className="mb-xl">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-md">
          {onlineSteps.map((step, i) => (
            <div key={step.title} className="p-md bg-surface border border-outline-variant rounded-xl flex items-start gap-md">
              <span className="flex-shrink-0 w-8 h-8 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center font-bold text-sm">{i + 1}</span>
              <div>
                <p className="font-label-md text-label-md text-on-surface mb-xs">{step.title}</p>
                <p className="text-body-md text-on-surface-variant">{step.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 可核对算例：3:20–3:45 循环 8 遍 */}
      <section className="mb-xl">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-lg text-center">Checked example: a 25-second loop repeated 8 times</h2>
        <div className="max-w-3xl mx-auto p-md bg-surface border border-outline-variant rounded-xl flex items-start gap-md">
          <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0">
            <Play className="w-6 h-6 text-primary" />
          </div>
          <div>
            <p className="font-label-md text-label-md text-on-surface mb-xs">How long does a 3:20–3:45 loop ×8 take?</p>
            <p className="text-body-md text-on-surface-variant">
              Set marker A at 3:20 and marker B at 3:45 — that passage is 25 seconds. Repeat it 8 times and you get 8 × 25 = 200 seconds,
              which is <strong>about 3 minutes 20 seconds</strong> of continuous drilling before the repeater stops. At 0.75x the same
              session stretches to about 4 minutes 27 seconds with the pitch unchanged — useful for a tricky chord change or a fast spoken
              line. You can verify the math on any loop: length × count = total time.
            </p>
          </div>
        </div>
      </section>

      {/* A-B 复读步骤：音乐与语言各一例 */}
      <section className="mb-xl">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-lg text-center">A-B repeat, worked through twice</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-md max-w-3xl mx-auto">
          <div className="p-md bg-surface border border-outline-variant rounded-xl">
            <p className="font-label-md text-label-md text-on-surface mb-xs">Music example: a four-bar solo</p>
            <p className="text-body-md text-on-surface-variant">Load the track, drag marker A to 1:12 where the solo starts and marker B to 1:28 where it ends. Choose 10x and 0.75x speed. The <strong>audio looper</strong> replays those 16 seconds in tune at a learnable tempo until the run is under your fingers.</p>
          </div>
          <div className="p-md bg-surface border border-outline-variant rounded-xl">
            <p className="font-label-md text-label-md text-on-surface mb-xs">Language example: one fast sentence</p>
            <p className="text-body-md text-on-surface-variant">Load the dialogue, set A at 00:41.2 and B at 00:44.6 around the sentence you keep missing. Choose 10x at 0.5x speed. You hear the sentence slowed to half pace ten times in a row, then shadow it at 1x before moving on.</p>
          </div>
        </div>
      </section>

      {/* 调速不变调（online） */}
      <section className="mb-xl">
        <div className="p-md bg-surface border border-outline-variant rounded-xl max-w-3xl mx-auto flex items-start gap-md">
          <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0">
            <Headphones className="w-6 h-6 text-primary" />
          </div>
          <div>
            <p className="font-label-md text-label-md text-on-surface mb-xs">Slower without squeaky voices</p>
            <p className="text-body-md text-on-surface-variant">
              Speeds from 0.5x to 2x preserve the original pitch in the <strong>audio looper online</strong>, so a slowed-down vocal still
              sounds like the singer and a slowed-down sentence still sounds like the speaker. Combine any speed with any A/B range and
              repeat count.
            </p>
          </div>
        </div>
      </section>

      {/* 与竞品差别 */}
      <section className="mb-xl">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-lg text-center">How this audio repeater online is different</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-md max-w-3xl mx-auto">
          <div className="p-md bg-surface border border-outline-variant rounded-xl">
            <p className="font-label-md text-label-md text-on-surface mb-xs">No login, no file size limit</p>
            <p className="text-body-md text-on-surface-variant">Open the page and start looping — no sign-up wall, and no artificial cap on file size or length. Long recordings work as long as your browser can play them.</p>
          </div>
          <div className="p-md bg-surface border border-outline-variant rounded-xl">
            <p className="font-label-md text-label-md text-on-surface mb-xs">Audio, video and YouTube in one place</p>
            <p className="text-body-md text-on-surface-variant">The same site loops audio files, local video clips and YouTube links, so you never juggle three different tools for one practice session.</p>
          </div>
          <div className="p-md bg-surface border border-outline-variant rounded-xl">
            <p className="font-label-md text-label-md text-on-surface mb-xs">No popups, no interruptions</p>
            <p className="text-body-md text-on-surface-variant">No popup ads break your loop mid-practice. The tool stays quiet while the passage repeats, which matters when you are counting bars.</p>
          </div>
          <div className="p-md bg-surface border border-outline-variant rounded-xl">
            <p className="font-label-md text-label-md text-on-surface mb-xs">Files never leave your device</p>
            <p className="text-body-md text-on-surface-variant">Everything is processed locally in your browser — nothing is uploaded to a server, and nothing is stored after you close the tab.</p>
          </div>
        </div>
      </section>

      {/* FAQ（audio repeater online） */}
      <section className="max-w-3xl mx-auto mb-xl">
        <h2 className="font-headline-md text-headline-md text-on-surface text-center mb-lg">Questions about using the audio repeater online</h2>
        <div className="space-y-md">
          {onlineFaqs.map((faq, i) => (
            <details key={faq.q} className="border border-outline-variant rounded-xl p-md group">
              <summary className="cursor-pointer font-label-md text-label-md text-on-surface list-none flex justify-between items-center">
                {faq.q}
                <span className="text-on-surface-variant transition-transform group-open:rotate-180">▾</span>
              </summary>
              <p id={onlineFaqId(i)} className="mt-sm text-body-md text-on-surface-variant">{faq.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* 收尾工具引导 */}
      <section className="mb-xl">
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-lg text-center">
          <h2 className="font-headline-md text-headline-md text-on-surface mb-sm">Ready to loop your first passage?</h2>
          <p className="max-w-2xl mx-auto text-body-md text-on-surface-variant mb-md">
            Scroll up, drop in a file or paste a link, set A and B, and the <strong>ab repeater online</strong> is looping within seconds.
          </p>
          <button
            onClick={scrollToTool}
            className="inline-flex items-center gap-2 px-md py-sm bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:opacity-90 transition-opacity"
          >
            <ArrowUp className="w-4 h-4" />
            Back to the tool
          </button>
        </div>
      </section>

      {/* FAQ（原常见问题） */}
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

      {/* 回到工具 */}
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
