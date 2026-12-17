import { useLang } from '../lib/i18n';
import { useSeo } from '../lib/seo';
import { LIBRARIES, mapsLink, SCHOOLS, SCHOOL_PROFILE_FIELDS } from '../data/places';
import { PHOTOS } from '../data/photos';
import { Container, Headline, Label, Photo, Pill, Reveal, Row } from '../components/ui';
import { PageHero, SectionHead, Steps } from '../components/sections';
import { PlaceList } from '../components/PlaceList';

export default function Education() {
  useSeo('/education');
  const { t } = useLang();
  const archive = PHOTOS.filter((p) => p.category === 'education' && !SCHOOLS.some((s) => s.photo === p.id));
  return (
    <>
      <PageHero
        no="07"
        label={{ en: 'Education', ml: 'വിദ്യാഭ്യാസം' }}
        plain={{ en: 'Where we learned', ml: 'നാം ആദ്യാക്ഷരം' }}
        italic={{ en: 'our first letters.', ml: 'കുറിച്ചയിടങ്ങൾ.' }}
        intro={{
          en: 'Schools, madrasas, colleges and reading rooms in and around Edakkom — with their history, teachers and alumni memories.',
          ml: 'എടക്കോമിലും ചുറ്റുമുള്ള സ്കൂളുകളും മദ്രസകളും കോളേജുകളും വായനശാലകളും — അവയുടെ ചരിത്രവും അധ്യാപകരും പൂർവവിദ്യാർത്ഥികളുടെ ഓർമകളും.',
        }}
        photo="christ-nagar-lp-school"
      />

      <section className="px-3 sm:px-4">
        <div className="grid gap-10 rounded-[var(--radius-card)] bg-paper p-8 sm:p-12 lg:grid-cols-2 lg:gap-16 lg:p-16">
        <div>
          <Label className="text-ink-faint">{t({ en: 'The school in Edakkom', ml: 'എടക്കോമിലെ സ്കൂൾ' })}</Label>
          <Headline plain={{ en: 'Christ Nagar', ml: 'ക്രൈസ്റ്റ് നഗർ' }} italic={{ en: 'LP School.', ml: 'എൽ.പി. സ്കൂൾ.' }} className="mt-4 text-[clamp(2.1rem,4vw,3.2rem)]" />
          <p className="mt-5 leading-relaxed text-ink-soft">
            {t({
              en: 'The main school in Edakkom town, founded in 1976 in the years when the settler families from Travancore were building up the town. It stands near the Infant Jesus Church.',
              ml: 'എടക്കോം ടൗണിലെ പ്രധാന സ്കൂൾ. തിരുവിതാംകൂറിൽ നിന്നെത്തിയ കുടിയേറ്റ കുടുംബങ്ങൾ നാട് കെട്ടിപ്പടുത്ത കാലത്ത്, 1976-ൽ സ്ഥാപിതമായി. ഉണ്ണീശോ പള്ളിക്കടുത്താണ് സ്കൂൾ.',
            })}
          </p>
        </div>
        <div>
          <Row k={t({ en: 'Founded', ml: 'സ്ഥാപിതം' })} v="1976" />
          <Row k={t({ en: 'Classes', ml: 'ക്ലാസുകൾ' })} v={t({ en: '1 to 4 (lower primary)', ml: '1 മുതൽ 4 വരെ (ലോവർ പ്രൈമറി)' })} />
          <Row k={t({ en: 'Type', ml: 'തരം' })} v={t({ en: 'Private aided, boys and girls', ml: 'സ്വകാര്യ എയ്ഡഡ്, ആൺകുട്ടികളും പെൺകുട്ടികളും' })} />
          <Row k={t({ en: 'Medium', ml: 'മാധ്യമം' })} v={t({ en: 'Malayalam', ml: 'മലയാളം' })} />
          <Row k={t({ en: 'Address', ml: 'വിലാസം' })} v={t({ en: 'Edakkom Junction, Chapparappadava panchayat, Taliparamba taluk, Kannur 670581', ml: 'എടക്കോം കവല, ചപ്പാരപ്പടവ് പഞ്ചായത്ത്, തളിപ്പറമ്പ് താലൂക്ക്, കണ്ണൂർ 670581' })} />
          <div className="mt-6 flex flex-wrap gap-3">
            <Pill href={mapsLink('Christ Nagar LP School, Edakkom Kannur')}>{t({ en: 'Open in Maps', ml: 'മാപ്പിൽ കാണാം' })}</Pill>
            <Pill to="/churches" tone="outline">{t({ en: 'Edakkom church', ml: 'എടക്കോം പള്ളി' })}</Pill>
          </div>
        </div>
        </div>
      </section>

      <section className="pt-20 sm:pt-28">
        <Container>
          <SectionHead plain={{ en: 'How schooling', ml: 'വിദ്യാഭ്യാസം' }} italic={{ en: 'came here.', ml: 'ഇവിടെ എത്തിയത്.' }} />
          <div className="mt-14">
            <Steps
              items={[
                {
                  title: { en: 'Before modern schools', ml: 'ആധുനിക സ്കൂളുകൾക്ക് മുമ്പ്' },
                  body: {
                    en: 'Children learned their letters in village ezhuthupallis. Under the Madras Presidency, the first government primary schools began to reach the Taliparamba and Chapparappadava area.',
                    ml: 'ഗ്രാമത്തിലെ എഴുത്തുപള്ളികളിലാണ് കുട്ടികൾ അക്ഷരം പഠിച്ചത്. മദ്രാസ് പ്രസിഡൻസിയുടെ കാലത്ത് ആദ്യ സർക്കാർ പ്രൈമറി സ്കൂളുകൾ തളിപ്പറമ്പ്, ചപ്പാരപ്പടവ് മേഖലയിൽ എത്തിത്തുടങ്ങി.',
                  },
                },
                {
                  title: { en: 'The settler years', ml: 'കുടിയേറ്റ കാലം' },
                  body: {
                    en: 'Migration into the Chapparappadava – Edakkom area began in 1942 and peaked in the 1950s and 60s. New parishes followed, such as Infant Jesus Church in 1962, and schools supported by the community.',
                    ml: 'ചപ്പാരപ്പടവ് – എടക്കോം മേഖലയിലേക്കുള്ള കുടിയേറ്റം 1942-ൽ തുടങ്ങി 1950–60-കളിൽ ഏറ്റവും ശക്തമായി. തുടർന്ന് പുതിയ ഇടവകകളും (ഉണ്ണീശോ പള്ളി, 1962) നാട്ടുകാരുടെ പിന്തുണയോടെ സ്കൂളുകളും വന്നു.',
                  },
                },
                {
                  title: { en: 'A school of our own', ml: 'നാടിന് സ്വന്തം സ്കൂൾ' },
                  body: {
                    en: 'Christ Nagar LP School opened in 1976, giving Edakkom’s youngest children a school close to home.',
                    ml: '1976-ൽ ക്രൈസ്റ്റ് നഗർ എൽ.പി. സ്കൂൾ തുടങ്ങിയതോടെ എടക്കോമിലെ കൊച്ചുകുട്ടികൾക്ക് വീടിനടുത്ത് സ്കൂളായി.',
                  },
                },
              ]}
            />
          </div>
        </Container>
      </section>

      <section className="py-20 sm:py-28">
        <Container>
          <SectionHead
            no="A"
            label={{ en: 'Institutions', ml: 'സ്ഥാപനങ്ങൾ' }}
            plain={{ en: 'Schools near', ml: 'എടക്കോമിനടുത്തുള്ള' }}
            italic={{ en: 'Edakkom.', ml: 'സ്കൂളുകൾ.' }}
            side={{
              en: 'From public listings, with approximate distances. Details will be verified against the Kerala government’s Sametham School Data Bank and the schools themselves.',
              ml: 'പൊതു ലിസ്റ്റിങ്ങുകളിൽ നിന്ന്, ഏകദേശ ദൂരത്തോടെ. കേരള സർക്കാരിന്റെ സമേതം സ്കൂൾ ഡാറ്റാ ബാങ്കുമായും സ്കൂളുകളുമായും ഒത്തുനോക്കി വിവരങ്ങൾ സ്ഥിരീകരിക്കും.',
            }}
          />
          <div className="mt-14">
            <PlaceList places={SCHOOLS} />
          </div>
        </Container>
      </section>

      <section className="pb-20 sm:pb-28">
        <Container>
          <SectionHead
            no="B"
            label={{ en: 'Libraries & reading rooms', ml: 'ലൈബ്രറികളും വായനശാലകളും' }}
            plain={{ en: 'A town', ml: 'വായിക്കുന്ന' }}
            italic={{ en: 'that reads.', ml: 'പട്ടണം.' }}
            side={{
              en: 'The vayanasala is the heart of a North Malabar town. Edakkom has a Public Library and the Mahatma Vayanashala at its centre, and a women’s library at Kanaramvayal.',
              ml: 'വായനശാലയാണ് ഉത്തര മലബാർ പട്ടണത്തിന്റെ ഹൃദയം. എടക്കോമിന്റെ കേന്ദ്രത്തിൽ പബ്ലിക് ലൈബ്രറിയും മഹാത്മ വായനശാലയും, കണാരംവയലിൽ വനിതാ ലൈബ്രറിയും.',
            }}
          />
          <div className="mt-14">
            <PlaceList places={LIBRARIES} />
          </div>
        </Container>
      </section>

      <section className="mx-3 rounded-[var(--radius-card)] bg-coal py-20 text-ivory sm:mx-4 sm:py-28">
        <Container className="grid gap-14 lg:grid-cols-[1fr_1.3fr]">
          <Reveal>
            <Label no="B" className="text-lime">{t({ en: 'School profiles', ml: 'സ്കൂൾ പ്രൊഫൈലുകൾ' })}</Label>
            <h2 className="headline mt-5 text-[clamp(2.2rem,4vw,3.4rem)]">
              {t({ en: 'Every school,', ml: 'ഓരോ സ്കൂളിനും' })} <em className="font-serif font-normal italic">{t({ en: 'its own story.', ml: 'സ്വന്തം കഥ.' })}</em>
            </h2>
            <p className="mt-6 max-w-md leading-relaxed text-ivory/65">
              {t({
                en: 'Headmasters, teachers, PTA members and alumni — help us build a full profile for each institution.',
                ml: 'പ്രധാനാധ്യാപകർ, അധ്യാപകർ, പി.ടി.എ. അംഗങ്ങൾ, പൂർവവിദ്യാർത്ഥികൾ — ഓരോ സ്ഥാപനത്തിനും പൂർണ പ്രൊഫൈൽ ഒരുക്കാൻ സഹായിക്കൂ.',
              })}
            </p>
            <Pill to="/contribute" tone="ivory" className="mt-8">{t({ en: 'Add school details', ml: 'സ്കൂൾ വിവരങ്ങൾ ചേർക്കൂ' })}</Pill>
          </Reveal>
          <Reveal delay={100}>
            <ol className="border-b border-ivory/12">
              {SCHOOL_PROFILE_FIELDS.map((f, i) => (
                <li key={f.en} className="flex items-baseline gap-5 border-t border-ivory/12 py-4">
                  <span className="font-mono text-xs text-lime">{String(i + 1).padStart(2, '0')}</span>
                  <span className="headline text-xl">{t(f)}</span>
                </li>
              ))}
            </ol>
          </Reveal>
        </Container>
      </section>

      <section className="py-20 sm:py-28">
        <Container>
          <SectionHead
            no="C"
            label={{ en: 'From the archive', ml: 'ആർക്കൈവിൽ നിന്ന്' }}
            plain={{ en: 'School days,', ml: 'പഴയ' }}
            italic={{ en: 'long ago.', ml: 'സ്കൂൾ ദിനങ്ങൾ.' }}
            side={{
              en: 'Edakkom’s old school, and representative photographs of Kerala schools in the early twentieth century.',
              ml: 'എടക്കോമിലെ പഴയ സ്കൂളും, ഇരുപതാം നൂറ്റാണ്ടിന്റെ തുടക്കത്തിലെ കേരളീയ സ്കൂളുകളുടെ മാതൃകാ ചിത്രങ്ങളും.',
            }}
          />
          <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {archive.map((p, i) => (
              <Reveal key={p.id} delay={i * 80}>
                <figure>
                  <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-bone-2">
                    <Photo src={p.src} alt={t(p.title)} className="size-full object-cover" />
                  </div>
                  <figcaption className="mt-3">
                    <p className="headline text-lg">{t(p.title)}</p>
                    <p className="mt-1 text-sm text-ink-soft">{t(p.caption)}</p>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}
