import '@fontsource-variable/instrument-sans';
import './globals.css';
import {cookies} from 'next/headers';
import {card} from '../lib/card.mjs';
import {langCookie,pickLang} from '../lib/i18n.mjs';
import {LangProvider} from './lang';
const currentLang=async()=>pickLang((await cookies()).get(langCookie)?.value);
export async function generateMetadata(){return {metadataBase:new URL('https://orbitoffice.javiercela.me'),...card('/','Orbit Office','Hand work to your AI agents and review what they deliver',await currentLang())}}
export default async function Layout({children}){const lang=await currentLang();return <html lang={lang}><body><LangProvider initial={lang}>{children}</LangProvider></body></html>}
