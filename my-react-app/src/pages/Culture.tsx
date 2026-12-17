import { useLang } from '../lib/i18n';
import { useSeo } from '../lib/seo';
import { CULTURE } from '../data/culture';
import { PHOTOS } from '../data/photos';
import { RELIGIOUS, RELIGIOUS_GROUPS } from '../data/places';
import { Container, Label, Photo, Pill, Reveal, StatusBadge } from '../components/ui';
import { LimeCta, PageHero, PhotoCarousel, SectionHead } from '../components/sections';
import { PlaceList } from '../components/PlaceList';

const jump = 'rounded-full border border-ivory/35 px-5 py-2.5 text-[0.92rem] font-medium transition-colors hover:bg-ivory/10';

/** Places of worship and the traditions around them, on one page. /religious-places leads here. */
export default function Culture() {
  useSeo('/culture');
  const { t } = useLang();
  const withPhoto = CULTURE.filter((c) => c.photo);
  const without = CULTURE.filter((c) => !c.photo);
  return (
    <>
      <PageHero
        no="05"
        label={{ en: 'Worship & culture', ml: 'ആരാധനയും സംസ്കാരവും' }}
        plain={{ en: 'Where gods', ml: 'ദൈവങ്ങൾ' }}
        italic={{ en: 'walk among people.', ml: 'മനുഷ്യർക്കിടയിൽ നടക്കുന്നിടം.' }}
        intro={{
          en: 'The churches, temples and mosques of Edakkom, and the Theyyam, harvest festivals, feasts and nerchas that bring people together. Edakkom’s own festival dates and family traditions will be added as the community shares them.',
          ml: 'എടക്കോമിലെ പള്ളികളും ക്ഷേത്രങ്ങളും മസ്ജിദുകളും, നാടിനെ ഒന്നിപ്പിക്കുന്ന തെയ്യവും വിളവുത്സവങ്ങളും പെരുന്നാളുകളും നേർച്ചകളും. എടക്കോമിന്റെ സ്വന്തം ഉത്സവ തീയതികളും കുടുംബ പാരമ്പര്യങ്ങളും നാട്ടുകാർ പങ്കുവെക്കുന്നതനുസരിച്ച് ചേർക്കും.',
        }}
        photo="theyyam-shrine-day"
      >
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="#worship" className={jump}>{t({ en: 'Places of worship', ml: 'ആരാധനാലയങ്ങൾ' })} ↓</a>
          <a href="#traditions" className={jump}>{t({ en: 'Culture & tradition', ml: 'സംസ്കാരവും പാരമ്പര്യവും' })} ↓</a>
        </div>
      </PageHero>

      <section id="worship" className="scroll-mt-20 py-20 sm:py-28">
        <Container>
          <SectionHead
            label={{ en: 'In and around Edakkom', ml: 'എടക്കോമിലും ചുറ്റുപാടും' }}
            plain={{ en: 'Places of', ml: 'ഭക്തിയുടെ' }}
            italic={{ en: 'worship.', ml: 'ഇടങ്ങൾ.' }}
            side={{
              en: `${RELIGIOUS.length} places from Google Maps listings, Malayalam Wikipedia and public directories. Distances are approximate. Each will get its own page with history and festival dates — shared with the committees’ permission.`,
              ml: `ഗൂഗിൾ മാപ്പ്, മലയാളം വിക്കിപീഡിയ, പൊതു ഡയറക്ടറികൾ എന്നിവയിൽ നിന്നുള്ള ${RELIGIOUS.length} ഇടങ്ങൾ. ദൂരങ്ങൾ ഏകദേശമാണ്. ഓരോന്നിനും ചരിത്രവും ഉത്സവ തീയതികളുമുള്ള പേജ് — കമ്മിറ്റികളുടെ അനുമതിയോടെ — തയ്യാറാക്കും.`,
            }}
          />
          <div className="mt-16 space-y-20">
            {RELIGIOUS_GROUPS.map((g, i) => {
              const items = RELIGIOUS.filter((p) => p.group === g.id);
              return (
                <div key={g.id}>
                  <Reveal className="mb-8 flex items-baseline justify-between gap-4 border-b-2 border-coal pb-3">
                    <h2 className="headline text-[clamp(1.8rem,3vw,2.6rem)]">{t(g.label)}</h2>
                    <Label no={String(i + 1).padStart(2, '0')} className="text-ink-faint">{String(items.length)}</Label>
                  </Reveal>
                  <PlaceList places={items} />
                  {g.id === 'church' && (
                    <Pill to="/churches" className="mt-8">{t({ en: 'Edakkom church and all parishes nearby', ml: 'എടക്കോം പള്ളിയും സമീപ ഇടവകകളും' })}</Pill>
                  )}
                </div>
              );
            })}
          </div>
          <p className="mt-12 max-w-2xl text-sm text-ink-faint">
            {t({
              en: 'Is a place missing, or a name spelled wrongly? Send a correction and we will update the list.',
              ml: 'ഏതെങ്കിലും സ്ഥലം വിട്ടുപോയോ, പേരിൽ തെറ്റുണ്ടോ? തിരുത്ത് അയക്കൂ, പട്ടിക പുതുക്കാം.',
            })}
          </p>
        </Container>
      </section>

      <section id="traditions" className="scroll-mt-20 pb-20 sm:pb-28">
        <Container className="space-y-24 sm:space-y-32">
          <SectionHead
            label={{ en: 'Culture & tradition', ml: 'സംസ്കാരവും പാരമ്പര്യവും' }}
            plain={{ en: 'Theyyam, Onam', ml: 'തെയ്യം, ഓണം,' }}
            italic={{ en: 'and feasts.', ml: 'പെരുന്നാളുകൾ.' }}
            side={{ en: 'The shared calendar of North Malabar, from the Theyyam season to Onam and the parish feasts.', ml: 'തെയ്യക്കാലം മുതൽ ഓണവും പള്ളിപ്പെരുന്നാളുകളും വരെ, ഉത്തര മലബാർ ഒരുമിച്ച് കൊണ്ടാടുന്ന കലണ്ടർ.' }}
          />
          {withPhoto.map((c, i) => (
            <article key={c.id} className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
              <Reveal className={i % 2 ? 'lg:order-2' : ''}>
                <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-bone-2 sm:aspect-[5/4]">
                  <Photo src={c.photo!} alt={t(c.title)} className="size-full object-cover transition-transform duration-[1.4s] hover:scale-[1.03]" />
                </div>
              </Reveal>
              <Reveal delay={100}>
                <Label no={String(i + 1).padStart(2, '0')} className="text-ink-faint">{c.when ? t(c.when) : t({ en: 'Tradition', ml: 'പാരമ്പര്യം' })}</Label>
                <h2 className="headline mt-4 text-[clamp(2.4rem,4.6vw,4rem)]">{t(c.title)}</h2>
                <p className="mt-6 text-[1.1rem] leading-relaxed text-ink-soft">{t(c.body)}</p>
                <StatusBadge status={c.status} className="mt-6" />
              </Reveal>
            </article>
          ))}
        </Container>
      </section>

      <PhotoCarousel
        photos={PHOTOS.filter((p) => p.category === 'festivals' || p.id === 'old-theyyam-umbrellas')}
        no="—"
        label={{ en: 'In pictures', ml: 'ചിത്രങ്ങളിൽ' }}
        plain={{ en: 'Colour, fire', ml: 'നിറം, തീ,' }}
        italic={{ en: 'and rhythm.', ml: 'താളം.' }}
      />

      <section className="py-20 sm:py-28">
        <Container>
          <SectionHead
            label={{ en: 'More traditions', ml: 'മറ്റു പാരമ്പര്യങ്ങൾ' }}
            plain={{ en: 'Songs, food', ml: 'പാട്ടും രുചിയും' }}
            italic={{ en: 'and childhood.', ml: 'കുട്ടിക്കാലവും.' }}
            side={{ en: 'Share a recipe, a song, a game or a custom your family still keeps.', ml: 'നിങ്ങളുടെ കുടുംബം ഇപ്പോഴും കാത്തുസൂക്ഷിക്കുന്ന ഒരു പാചകക്കുറിപ്പോ പാട്ടോ കളിയോ ആചാരമോ പങ്കുവെക്കൂ.' }}
          />
          <div className="mt-14 grid gap-px overflow-hidden rounded-2xl bg-ink/12 md:grid-cols-2 lg:grid-cols-4">
            {without.map((c, i) => (
              <Reveal key={c.id} delay={i * 60} className="flex flex-col bg-paper p-7">
                <p className="label text-ink-faint">{c.when ? t(c.when) : '—'}</p>
                <h3 className="headline mt-4 text-2xl">{t(c.title)}</h3>
                <p className="mt-3 flex-1 leading-relaxed text-ink-soft">{t(c.body)}</p>
                <StatusBadge status={c.status} className="mt-6 self-start" />
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <LimeCta
        photo="theyyam-fire-sparks"
        kicker={{ en: 'Festival calendar', ml: 'ഉത്സവ കലണ്ടർ' }}
        plain={{ en: 'When is the kaliyattam', ml: 'നമ്മുടെ കാവിലെ കളിയാട്ടം' }}
        italic={{ en: 'at our kavu?', ml: 'എന്നാണ്?' }}
        cta={{ en: 'Add a festival date', ml: 'ഉത്സവ തീയതി ചേർക്കൂ' }}
      />
    </>
  );
}
