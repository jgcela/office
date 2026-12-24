import {cookies} from 'next/headers';
import {card} from '../../lib/card.mjs';
import {langCookie,pickLang} from '../../lib/i18n.mjs';
export async function generateMetadata(){return {...card('/demo','Come in and give them work: Orbit Office demo','Six AI agents in a 3D office. Assign something and watch their lamp turn on',pickLang((await cookies()).get(langCookie)?.value)),robots:{index:false}}}
export default function Layout({children}){return children}
