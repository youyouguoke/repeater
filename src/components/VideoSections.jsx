import React from 'react';

// Content sections for the /video page (video repeater). Order matters:
// 1) start/end + speed worked example, 2) common uses for video files only,
// 3) looping a video clip vs looping YouTube (links to /youtube),
// 4) FAQ without the questions already answered on /youtube.
// English only, no pricing or upgrade offer.

const uses = [
  {
    title: 'Practice a dance combination',
    body: 'Load the rehearsal video, repeat part of the video that holds the tricky eight-count, and loop video playback until the movement feels natural.',
  },
  {
    title: 'Review a sports clip',
    body: 'Loop a swing, a serve or a footwork sequence from a local MP4 recording and step through it frame by frame with the video repeater.',
  },
  {
    title: 'Follow a recorded tutorial',
    body: 'Use the video looper on a downloaded lesson or screen recording so each demonstration repeats without dragging the playhead back.',
  },
  {
    title: 'Study your own footage',
    body: 'Film yourself, drop the file in, and loop the section you want to improve — the file never leaves your device.',
  },
];

const faqs = [
  {
    q: 'How do I repeat part of a video file?',
    a: 'Drop or pick a video file, then drag the A and B markers (or press Set A / Set B while playing) to mark the section you want to repeat. Press Play and the video repeater loops between those two points.',
  },
  {
    q: 'Can I loop a video section at a slower speed?',
    a: 'Yes. The loop keeps running while you change speed, so you can loop a clip at 0.75x, 0.5x or slower without resetting the loop points.',
  },
  {
    q: 'Which video files can the video looper play?',
    a: 'MP4, WebM, MOV and M4V files that your browser can already play. If it opens in a browser tab, the video repeater can loop it — no conversion step.',
  },
  {
    q: 'Is my video uploaded anywhere?',
    a: 'No. The video looper runs entirely in your browser and reads the file locally on your device. Nothing is uploaded to a server.',
  },
  {
    q: 'Does the video repeater work on a phone?',
    a: 'Yes. You can drop or pick a file, drag the A/B markers with touch, and loop video sections on modern iOS and Android browsers.',
  },
];

export default function VideoSections() {
  return (
    <div className="video-sections">
      {/* 1. Setting start/end time and speed, with a checkable example */}
      <section className="mb-xl">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-lg text-center">
          Setting start and end time — loop video at any speed
        </h2>
        <p className="max-w-3xl mx-auto text-body-lg text-on-surface-variant mb-lg">
          The video repeater loops the stretch between marker A (start) and marker B (end). Drag the markers on the
          timeline, or play the video and press <strong>Set A</strong> and <strong>Set B</strong> at the right moments.
          The speed control changes how fast each repetition plays without touching the loop points.
        </p>
        <div className="max-w-3xl mx-auto p-md bg-surface border border-outline-variant rounded-xl flex items-start gap-md">
          <span className="flex-shrink-0 w-8 h-8 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center font-bold text-sm">✓</span>
          <div>
            <p className="font-label-md text-label-md text-on-surface mb-xs">A checkable example: 00:12 to 00:26 at 0.75x</p>
            <p className="text-body-md text-on-surface-variant">
              Set marker A at <strong>00:12</strong> and marker B at <strong>00:26</strong>, then set the speed to{' '}
              <strong>0.75x</strong>. Press Play: the video repeater loops that 14-second section over and over, and each
              pass takes about 19 seconds — slow enough to follow along, fast enough to keep the rhythm. Try it with any
              video file on this page and check the A/B readouts against these numbers.
            </p>
          </div>
        </div>
      </section>

      {/* 2. Common uses, video files only */}
      <section className="mb-xl">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-lg text-center">
          Common uses for a video looper
        </h2>
        <p className="max-w-3xl mx-auto text-body-lg text-on-surface-variant mb-lg">
          These uses all start from a video file on your device — an MP4, WebM, MOV or M4V clip. If your source lives on
          YouTube instead, the <a href="/youtube" className="text-primary hover:underline">YouTube looper</a> is the tool for that. For
          sentence-by-sentence study, the <a href="/language-learning" className="text-primary hover:underline">language learning repeater</a> adds
          subtitles, shadowing and dictation, and the <a href="/audio-repeater-for-music-practice" className="text-primary hover:underline">music practice looper</a>
          applies the same A/B loop routine to audio recordings.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-md max-w-4xl mx-auto">
          {uses.map((use) => (
            <div key={use.title} className="p-md bg-surface border border-outline-variant rounded-xl hover:border-primary-container transition-colors">
              <p className="font-label-md text-label-md text-on-surface mb-xs">{use.title}</p>
              <p className="text-body-md text-on-surface-variant">{use.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Looping a video clip vs looping YouTube */}
      <section className="mb-xl">
        <h2 className="font-headline-md text-headline-md text-on-surface mb-lg text-center">
          Looping a video clip vs looping YouTube
        </h2>
        <div className="max-w-3xl mx-auto p-md bg-surface border border-outline-variant rounded-xl space-y-md">
          <p className="text-body-md text-on-surface-variant">
            Both tools do the same job — set a start and end point and repeat the section — but they take different
            input. This <strong>video repeater</strong> works with video files stored on your device: you paste or drop an
            MP4, WebM, MOV or M4V clip, and everything plays and loops locally in your browser, so even footage you
            recorded yourself works and nothing is uploaded.
          </p>
          <p className="text-body-md text-on-surface-variant">
            The <a href="/youtube" className="text-primary hover:underline">YouTube looper</a> takes a YouTube link
            instead of a file: paste the URL, set A and B on the timeline, and repeat a section without a download or a
            browser extension. Use the video repeater when you have the file, and the YouTube looper when the video
            lives online.
          </p>
        </div>
      </section>

      {/* 4. FAQ (no questions repeated from /youtube) */}
      <section id="video-faq" className="max-w-3xl mx-auto mb-xl">
        <h2 className="font-headline-md text-headline-md text-on-surface text-center mb-lg">Video repeater FAQ</h2>
        <div className="space-y-md">
          {faqs.map((faq) => (
            <details key={faq.q} className="border border-outline-variant rounded-xl p-md group">
              <summary className="cursor-pointer font-label-md text-label-md text-on-surface list-none flex justify-between items-center">
                {faq.q}
                <span className="text-on-surface-variant transition-transform group-open:rotate-180">▾</span>
              </summary>
              <p className="mt-sm text-body-md text-on-surface-variant">{faq.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
