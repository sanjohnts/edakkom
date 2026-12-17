import { useLang } from '../lib/i18n';
import { useSeo } from '../lib/seo';
import { EDAKKOM_PARISH as E, NEARBY_PARISHES, PARISH_LIST_URL, parishMap } from '../data/churches';
import { RELIGIOUS } from '../data/places';
import { Container, Headline, Label, Pill, Reveal, Row } from '../components/ui';
import { LimeCta, PageHero, SectionHead, SplitPanel, StatRow } from '../components/sections';
import { PlaceList } from '../components/PlaceList';

/** Churches named in public listings that are not in the archdiocese's parish list. */
const OTHERS = ['st-paul', 'st-mary-kappela', 'st-thomas-mangara', 'st-jude-madamthattu'];
const tel = (n: string) => `tel:${n.replace(/\s/g, '')}`;
const link = 'border-b border-ink/30 pb-0.5 hover:border-ink';

export default function Churches() {
  useSeo('/churches');
  const { t } = useLang();
  return (
    <>
      <PageHero
        no="06"
        label={{ en: 'Churches', ml: 'ക്രൈസ്തവ ദേവാലയങ്ങൾ' }}
        plain={{ en: 'Edakkom church', ml: 'എടക്കോം പള്ളിയും' }}
        italic={{ en: 'and its neighbours.', ml: 'അയൽ ഇടവകകളും.' }}
        intro={{
          en: `Infant Jesus Church, Edakkom, and the ${NEARBY_PARISHES.length} parishes within 8 km: when each began, how many families it has, its phone number and where to find it.`,
          ml: `എടക്കോം ഉണ്ണീശോ പള്ളിയും 8 കി.മീ. ചുറ്റളവിലെ ${NEARBY_PARISHES.length} ഇടവകകളും: തുടങ്ങിയ വർഷം, കുടുംബങ്ങളുടെ എണ്ണം, ഫോൺ നമ്പർ, എത്താനുള്ള വഴി.`,
        }}
        photo="edakkom-aerial"
      />

      <section className="pt-20 pb-12 sm:pt-28">
        <Container>
          <StatRow
            items={[
              { value: String(E.est), label: { en: 'Parish established', ml: 'ഇടവക സ്ഥാപിതമായത്' } },
              { value: String(E.families), label: { en: 'Families', ml: 'കുടുംബങ്ങൾ' } },
              { value: E.members.toLocaleString('en-IN'), label: { en: 'Members', ml: 'അംഗങ്ങൾ' } },
              { value: String(NEARBY_PARISHES.length), label: { en: 'Parishes within 8 km', ml: '8 കി.മീ. ഉള്ളിലെ ഇടവകകൾ' } },
            ]}
          />
        </Container>
      </section>

      <SplitPanel photo="edakkom-aerial">
        <div>
          <Label className="text-ink-faint">{t({ en: 'The parish of Edakkom', ml: 'എടക്കോം ഇടവക' })}</Label>
          <Headline plain={{ en: 'Infant Jesus', ml: 'ഉണ്ണീശോ' }} italic={{ en: 'Church.', ml: 'പള്ളി.' }} className="mt-4 text-[clamp(2.1rem,4vw,3.2rem)]" />
          <p className="mt-5 leading-relaxed text-ink-soft">
            {t({
              en: 'The Syro-Malabar Catholic parish of Edakkom, also called Christ Nagar. It grew from the farming families who moved here from Travancore; settlement in the Chapparappadava area began in 1942. Christ Nagar LP School (1976) and the Bishop Valloppilly Memorial Orphanage (1982) are listed with the parish.',
              ml: 'ക്രൈസ്റ്റ് നഗർ എന്നും അറിയപ്പെടുന്ന എടക്കോമിലെ സീറോ മലബാർ കത്തോലിക്കാ ഇടവക. തിരുവിതാംകൂറിൽ നിന്ന് കുടിയേറിയ കർഷക കുടുംബങ്ങളിൽ നിന്നാണ് ഇടവക വളർന്നത്; ചപ്പാരപ്പടവ് മേഖലയിൽ കുടിയേറ്റം തുടങ്ങിയത് 1942-ൽ. ക്രൈസ്റ്റ് നഗർ എൽ.പി. സ്കൂളും (1976) ബിഷപ്പ് വള്ളോപ്പിള്ളി മെമ്മോറിയൽ അനാഥാലയവും (1982) ഇടവകയോടൊപ്പം ലിസ്റ്റ് ചെയ്തിരിക്കുന്നു.',
            })}
          </p>
        </div>
        <div>
          <Row k={t({ en: 'Vicar', ml: 'വികാരി' })} v={E.vicar} />
          <Row k={t({ en: 'Phone', ml: 'ഫോൺ' })} v={<a href={tel(E.phone)} className={link}>{E.phone}</a>} />
          <Row k={t({ en: 'Address', ml: 'വിലാസം' })} v={E.address} />
          <Row k={t({ en: 'Forane', ml: 'ഫൊറോന' })} v={t(E.forane)} />
          <Row k={t({ en: 'Archdiocese', ml: 'അതിരൂപത' })} v={t({ en: 'Tellicherry (Thalassery)', ml: 'തലശ്ശേരി' })} />
          <Row k={t({ en: 'Holy Mass', ml: 'വിശുദ്ധ കുർബാന' })} v={t({ en: 'Please call the parish for current times', ml: 'ഇപ്പോഴത്തെ സമയം അറിയാൻ പള്ളിയിലേക്ക് വിളിക്കൂ' })} />
          <div className="mt-6 flex flex-wrap gap-3">
            <Pill href={parishMap(E)}>{t({ en: 'Open in Maps', ml: 'മാപ്പിൽ കാണാം' })}</Pill>
            <Pill to="/education" tone="outline">{t({ en: 'Christ Nagar school', ml: 'ക്രൈസ്റ്റ് നഗർ സ്കൂൾ' })}</Pill>
          </div>
        </div>
      </SplitPanel>

      <SplitPanel photo="church-golden-statue" flip>
        <div>
          <Label className="text-ink-faint">{t({ en: 'From our past', ml: 'നമ്മുടെ ഓർമകളിൽ' })}</Label>
          <Headline plain={{ en: 'The old', ml: 'എടക്കോം' }} italic={{ en: 'church.', ml: 'പഴയ പള്ളി.' }} className="mt-4 text-[clamp(2.1rem,4vw,3.2rem)]" />
          <p className="mt-5 leading-relaxed text-ink-soft">
            {t({
              en: 'Edakkom’s old church stands at the top of a wide flight of steps, with a golden statue above the door. This photo was taken in January 2025. Do you know when it was built, or have older photos of it? Please share them.',
              ml: 'വീതിയേറിയ പടവുകൾക്കു മുകളിലാണ് എടക്കോമിലെ പഴയ പള്ളി; വാതിലിനു മുകളിൽ സ്വർണ്ണനിറത്തിലുള്ള രൂപം കാണാം. 2025 ജനുവരിയിൽ എടുത്ത ചിത്രം. പള്ളി പണിത വർഷം അറിയാമോ, പഴയ ഫോട്ടോകൾ കൈയിലുണ്ടോ? പങ്കുവെക്കൂ.',
            })}
          </p>
        </div>
        <Pill to="/contribute" className="self-start">{t({ en: 'Share a photo or story', ml: 'ഫോട്ടോയോ കഥയോ പങ്കുവെക്കാം' })}</Pill>
      </SplitPanel>

      <section className="py-20 sm:py-28">
        <Container>
          <SectionHead
            label={{ en: 'Nearest first', ml: 'അടുത്തുള്ളവ ആദ്യം' }}
            plain={{ en: 'Churches', ml: 'സമീപത്തെ' }}
            italic={{ en: 'nearby.', ml: 'പള്ളികൾ.' }}
            side={{
              en: 'Parishes of the Archdiocese of Tellicherry. Distances are in a straight line from Edakkom church; the road is longer.',
              ml: 'തലശ്ശേരി അതിരൂപതയിലെ ഇടവകകൾ. എടക്കോം പള്ളിയിൽ നിന്ന് നേർരേഖയിലുള്ള ദൂരമാണ്; റോഡ് മാർഗം കൂടുതലുണ്ടാകും.',
            }}
          />
          <ul className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {NEARBY_PARISHES.map((p, i) => (
              <Reveal as="li" key={p.id} delay={(i % 3) * 60} className="flex flex-col rounded-2xl bg-paper p-6">
                <p className="text-sm text-ink-faint">
                  ≈ {p.km.toFixed(1)} {t({ en: 'km', ml: 'കി.മീ.' })}
                  {p.main && ` · ${t({ en: 'forane church', ml: 'ഫൊറോന പള്ളി' })}`}
                </p>
                <h3 className="headline mt-2 text-[1.7rem]">{t(p.place)}</h3>
                <p className="text-ink-soft">{t(p.patron)}</p>
                <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-ink/15 pt-4">
                  {([
                    [{ en: 'Since', ml: 'വർഷം' }, String(p.est)],
                    [{ en: 'Families', ml: 'കുടുംബങ്ങൾ' }, String(p.families)],
                    [{ en: 'Members', ml: 'അംഗങ്ങൾ' }, p.members.toLocaleString('en-IN')],
                  ] as const).map(([k, v]) => (
                    <div key={k.en}>
                      <dt className="text-xs text-ink-faint">{t(k)}</dt>
                      <dd className="mt-0.5 font-medium tabular-nums">{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-4 flex-1 space-y-1 text-sm text-ink-soft">
                  <p>{t({ en: 'Vicar', ml: 'വികാരി' })}: {p.vicar}</p>
                  <p>{t({ en: 'Forane', ml: 'ഫൊറോന' })}: {t(p.forane)}</p>
                  <p>{p.address}</p>
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium">
                  <a href={tel(p.phone)} className={link}>{p.phone}</a>
                  <a href={parishMap(p)} target="_blank" rel="noreferrer" className={link} aria-label={`${p.place.en}: ${t({ en: 'Open in Maps', ml: 'മാപ്പിൽ കാണാം' })}`}>
                    {t({ en: 'Map', ml: 'മാപ്പ്' })} ↗
                  </a>
                </div>
              </Reveal>
            ))}
          </ul>
          <p className="mt-8 max-w-2xl text-sm leading-relaxed text-ink-faint">
            {t({
              en: 'Source: the archdiocese’s parish list, read in December 2026. Vicars are transferred from time to time and family numbers change.',
              ml: 'സ്രോതസ്സ്: അതിരൂപതയുടെ ഇടവക പട്ടിക, 2026 ഡിസംബറിൽ നോക്കിയത്. വികാരിമാർ സ്ഥലംമാറാം; കുടുംബങ്ങളുടെ എണ്ണവും മാറാം.',
            })}{' '}
            <a href={PARISH_LIST_URL} target="_blank" rel="noreferrer" className={link}>{t({ en: 'See the list', ml: 'പട്ടിക കാണാം' })} ↗</a>
          </p>
        </Container>
      </section>

      <section className="pb-20 sm:pb-28">
        <Container>
          <SectionHead
            plain={{ en: 'More churches', ml: 'മറ്റു പള്ളികളും' }}
            italic={{ en: 'and chapels.', ml: 'കപ്പേളകളും.' }}
            side={{
              en: 'Named in public listings. We do not have their founding year or contacts yet. If you know them, please tell us.',
              ml: 'പൊതു ലിസ്റ്റിങ്ങുകളിൽ കാണുന്നവ. സ്ഥാപിത വർഷവും ഫോൺ നമ്പറും ഞങ്ങൾക്ക് ലഭിച്ചിട്ടില്ല. അറിയാമെങ്കിൽ അറിയിക്കൂ.',
            }}
          />
          <PlaceList places={RELIGIOUS.filter((p) => OTHERS.includes(p.id)).map((p) => ({ ...p, photo: undefined }))} />
          <Pill to="/culture" tone="outline" className="mt-10">{t({ en: 'Temples and mosques of Edakkom', ml: 'എടക്കോമിലെ ക്ഷേത്രങ്ങളും മസ്ജിദുകളും' })}</Pill>
        </Container>
      </section>

      <LimeCta
        photo="edakkom-aerial"
        kicker={{ en: 'Send us your parish’s history, feast dates, Mass times and old photos.', ml: 'നിങ്ങളുടെ ഇടവകയുടെ ചരിത്രവും തിരുനാൾ തീയതികളും കുർബാന സമയവും പഴയ ഫോട്ടോകളും അയക്കൂ.' }}
        plain={{ en: 'Share', ml: 'ഇടവകയുടെ' }}
        italic={{ en: 'your parish story.', ml: 'കഥ പറയൂ.' }}
        cta={{ en: 'Send details', ml: 'വിവരങ്ങൾ അയക്കൂ' }}
      />
    </>
  );
}
