import React from 'react';
import { Music, Play, FileAudio, Headphones, Mic, ShieldCheck, ArrowUp } from 'lucide-react';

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
];

export default function LandingSections() {
  const faqId = (i) => `landing-faq-${i}`;

  const scrollToTool = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="landing-sections">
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
              It is a simple, proven way to train your ear for any language.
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
