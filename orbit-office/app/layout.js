import '@fontsource-variable/instrument-sans';
import './globals.css';
import {card} from '../lib/card.mjs';
export const metadata={metadataBase:new URL('https://orbitoffice.javiercela.me'),...card('/','Orbit Office','Reparte trabajo a tus agentes de IA y revisa lo que entregan')};
export default function Layout({children}){return <html lang="es"><body>{children}</body></html>}
