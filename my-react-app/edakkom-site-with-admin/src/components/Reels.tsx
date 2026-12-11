import type { SyntheticEvent } from 'react';
import { useLang } from '../lib/i18n';
import { CONTACT, instagramUrl } from '../data/site';
import { REELS, type Reel, type VideoRow } from '../data/videos';
import { useContent } from '../lib/useContent';
import { publicPhotoUrl, publicVideoUrl } from '../lib/supabase';

function fromRow(r: VideoRow): Reel {
  const caption = r.caption_en || '';
  const credit = r.credit ? `${caption ? ' · ' : ''}📷 ${r.credit}` : '';
  return {
    id: r.id,
    src: publicVideoUrl(r.storage_path),
    poster: r.poster_path ? publicPhotoUrl(r.poster_path) : undefined,
    title: { en: r.title_en, ml: r.title_ml || r.title_en },
    caption: { en: caption + credit, ml: (r.caption_ml || caption) + credit },
  };
}
import { Container, Headline, Label, Pill, Reveal } from './ui';

/** Starting one reel pauses any other video on the page. */
function pauseOthers(e: SyntheticEvent<HTMLVideoElement>) {
  document.querySelectorAll('video').forEach((v) => v !== e.currentTarget && v.pause());
}

/** The site's Instagram reels, playable on the page as tall 9:16 cards. */
export function Reels() {
  const { t } = useLang();
  const reels = useContent<Reel, VideoRow>('video_items', REELS, fromRow);
  return (
    <section className="pb-20 sm:pb-28">
      <Container>
        <div className="grid gap-10 lg:grid-cols-[1fr_auto] lg:items-center lg:gap-16">
          <Reveal>
            <Label className="text-ink-faint">{t({ en: 'Reels', ml: 'റീലുകൾ' })}</Label>
            <Headline plain={{ en: 'Edakkom,', ml: 'എടക്കോം,' }} italic={{ en: 'in motion.', ml: 'കണ്ടറിയാം.' }} className="mt-4 text-[clamp(2.3rem,5vw,4.3rem)]" />
            <p className="mt-6 max-w-md leading-relaxed text-ink-soft">
              {t({
                en: 'Short reels from our Instagram — the town from above, and a day trip to nine places around Kannur.',
                ml: 'ഞങ്ങളുടെ ഇൻസ്റ്റഗ്രാമിലെ ചെറു വീഡിയോകൾ — ആകാശത്തു നിന്നുള്ള എടക്കോം, ഒപ്പം കണ്ണൂരിലെ ഒൻപത് സ്ഥലങ്ങളിലേക്ക് ഒരു ദിവസത്തെ യാത്ര.',
              })}
            </p>
            {CONTACT.instagram && (
              <Pill href={instagramUrl(CONTACT.instagram)} className="mt-8">
                {t({ en: 'More on Instagram', ml: 'കൂടുതൽ ഇൻസ്റ്റഗ്രാമിൽ' })}
                <span className="hidden sm:inline"> · @{CONTACT.instagram}</span>
              </Pill>
            )}
          </Reveal>
          <div className="grid grid-cols-2 gap-3 sm:gap-5">
            {reels.map((r, i) => (
              <Reveal key={r.id} as="figure" delay={i * 100} className="lg:w-[17.5rem]">
                {/* preload={r.poster ? 'none' : 'metadata'}: nothing is downloaded until the visitor presses play
                    (videos without a cover image load just enough to show their first frame). */}
                <video
                  src={r.src}
                  poster={r.poster}
                  controls
                  playsInline
                  preload={r.poster ? 'none' : 'metadata'}
                  onPlay={pauseOthers}
                  aria-label={t(r.title)}
                  className="aspect-[9/16] w-full rounded-[var(--radius-card)] bg-coal object-cover"
                />
                <figcaption className="mt-3 px-1">
                  <p className="headline text-[1.1rem] leading-snug sm:text-[1.35rem]">{t(r.title)}</p>
                  <p className="mt-1 text-xs text-ink-faint sm:text-sm">{t(r.caption)}</p>
                </figcaption>
              </Reveal>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
