import React from 'react';
import { Music, Play, Gauge, Timer, ArrowUp, Youtube, Video, Languages } from 'lucide-react';

const steps = [
  {
    title: '1. Load your audio',
    body: 'Drop an MP3, WAV, M4A, AAC or OGG file onto the tool at the top of this page. The waveform appears instantly, right in your browser.',
  },
  {
    title: '2. Set the A and B points',
    body: 'Play until you reach the start of the passage, then set marker A; continue to the end and set marker B. Nudge either marker for second-level precision.',
  },
  {
    title: '3. Loop, slow, repeat',
    body: 'Press play and the section repeats between A and B. Pick a repeat count (1x, 5x, 10x or infinite) and any speed from 0.5x to 2x without changing pitch.',
  },
];

const faqs = [
  {
    q: 'How do I set the loop points?',
    a: 'Play the file, press A (or the Set A button) at the start of the passage and B at the end. The loop between A and B starts immediately.',
  },
  {
    q: 'Do I need to upload my files?',
    a: 'No. The audio repeater runs entirely in your browser — your file never leaves your device and no account is required.',
  },
  {
    q: 'Can I slow down audio without changing the pitch?',
    a: 'Yes. Choose any speed from 0.5x to 2x and the pitch stays the same, so solos and sentences stay at their original key.',
  },
  {
    q: 'Does it work for video and YouTube too?',
    a: 'Yes. Use the video repeater for local MP4 or WebM clips and the YouTube repeater for online videos — both loop any section the same way.',
  },
  {
    q: 'Is the audio repeater free?',
    a: 'Yes. Looping, speed control and repeat counts are free to use, with nothing to install.',
  },
];

export default function LandingSections() {
  const faqId = (i) => `landing-faq-${i}`;

  const scrollToTool = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="landing-sections">
      {/* 1. 三步用法 */}
      <section className="mb-xl max-w-3xl mx-auto px-gutter">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-lg text-center">Use the audio repeater in three steps</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-md">
          {steps.map((step) => (
            <div key={step.title} className="p-md bg-surface border border-outline-variant rounded-xl">
              <p className="font-label-md text-label-md text-on-surface mb-xs">{step.title}</p>
              <p className="text-body-md text-on-surface-variant">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 2. 实测示例：3 秒吉他乐句 A=00:12.4 / B=00:15.1 */}
      <section className="mb-xl max-w-3xl mx-auto px-gutter">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-lg text-center">Tested example: a 3-second guitar phrase</h2>
        <div className="p-md bg-surface border border-outline-variant rounded-xl flex items-start gap-md">
          <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0">
            <Music className="w-6 h-6 text-primary" />
          </div>
          <div>
            <p className="font-label-md text-label-md text-on-surface mb-xs">A=00:12.4 → B=00:15.1, looped 10 times</p>
            <p className="text-body-md text-on-surface-variant">
              In a real practice track, a 3-second guitar phrase sits between 00:12.4 and 00:15.1. Before looping, playing the phrase once means
              scrubbing back by hand every time — most attempts land 0.2–0.3 seconds off, so the phrase is never heard the same way twice.
              After setting marker A at 00:12.4 and marker B at 00:15.1, the repeater returns to the exact same millisecond on every pass:
              ten clean repetitions in 30 seconds at 1x, or slow it to 0.5x and the same phrase stretches to 6 seconds per loop while staying in tune.
              That difference — exact restarts instead of hand-rolled rewinds — is what makes a difficult phrase learnable.
            </p>
          </div>
        </div>
      </section>

      {/* 3. 两种典型设置：慢放 / 间隔循环 */}
      <section className="mb-xl max-w-3xl mx-auto px-gutter">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-lg text-center">Two typical settings</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
          <div className="p-md bg-surface border border-outline-variant rounded-xl flex items-start gap-md">
            <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0">
              <Gauge className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="font-label-md text-label-md text-on-surface mb-xs">Slow playback practice</p>
              <p className="text-body-md text-on-surface-variant">Set A/B around the passage, choose 0.5x or 0.75x speed, and loop infinitely. The pitch stays unchanged, so you hear every note or syllable clearly.</p>
            </div>
          </div>
          <div className="p-md bg-surface border border-outline-variant rounded-xl flex items-start gap-md">
            <div className="w-12 h-12 rounded-lg bg-surface-container-high flex items-center justify-center flex-shrink-0">
              <Timer className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="font-label-md text-label-md text-on-surface mb-xs">Interval looping</p>
              <p className="text-body-md text-on-surface-variant">Loop a fixed count — for example 5x — at normal speed, then rest and repeat the set later. Great for memorizing solos, lyrics or dictation in short sessions.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. 导航与正文链接 */}
      <section className="mb-xl max-w-3xl mx-auto px-gutter">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-lg text-center">Repeaters for every source</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
          <a href="/video" className="p-md bg-surface border border-outline-variant rounded-xl flex items-start gap-md hover:border-primary transition-colors">
            <Video className="w-6 h-6 text-primary flex-shrink-0 mt-1" />
            <div>
              <p className="font-label-md text-label-md text-on-surface mb-xs">Video repeater</p>
              <p className="text-body-md text-on-surface-variant">The <strong>video repeater</strong> loops any section of an MP4 or WebM clip with frame-by-frame control — in your browser, no upload.</p>
            </div>
          </a>
          <a href="/youtube" className="p-md bg-surface border border-outline-variant rounded-xl flex items-start gap-md hover:border-primary transition-colors">
            <Youtube className="w-6 h-6 text-primary flex-shrink-0 mt-1" />
            <div>
              <p className="font-label-md text-label-md text-on-surface mb-xs">YouTube repeater</p>
              <p className="text-body-md text-on-surface-variant">The <strong>youtube repeater</strong> loops any part of a YouTube video — lectures, solos, choreography — without installing an extension.</p>
            </div>
          </a>
          <a href="/language-learning" className="p-md bg-surface border border-outline-variant rounded-xl flex items-start gap-md hover:border-primary transition-colors">
            <Languages className="w-6 h-6 text-primary flex-shrink-0 mt-1" />
            <div>
              <p className="font-label-md text-label-md text-on-surface mb-xs">Language learning repeater</p>
              <p className="text-body-md text-on-surface-variant">The <strong>language learning repeater</strong> loops single sentences for shadowing and dictation, with a guided intensive-listening routine.</p>
            </div>
          </a>
          <a href="/audio-repeater-for-music-practice" className="p-md bg-surface border border-outline-variant rounded-xl flex items-start gap-md hover:border-primary transition-colors">
            <Music className="w-6 h-6 text-primary flex-shrink-0 mt-1" />
            <div>
              <p className="font-label-md text-label-md text-on-surface mb-xs">Music practice looper</p>
              <p className="text-body-md text-on-surface-variant">The <strong>music practice looper</strong> guide shows a full practice routine: loop hard bars, slow them down, and build speed back up.</p>
            </div>
          </a>
        </div>
      </section>

      {/* 5. FAQ */}
      <section className="mb-xl max-w-3xl mx-auto px-gutter">
        <h2 className="font-headline-md text-headline-md text-on-surface text-center mb-lg">Audio repeater FAQ</h2>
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

      {/* 6. 回到工具引导 */}
      <section className="mb-xl max-w-3xl mx-auto px-gutter">
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-lg md:p-xl text-center">
          <h2 className="font-headline-md text-headline-md text-on-surface mb-sm">Ready to loop your first section?</h2>
          <p className="max-w-2xl mx-auto text-body-md text-on-surface-variant mb-md">
            You have seen how it works — now drop a file into the tool above, set A and B, and get a perfect loop in seconds.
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
    </div>
  );
}
