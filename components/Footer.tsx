import Link from 'next/link'
import Image from 'next/image'
import { FaFacebook, FaInstagram } from 'react-icons/fa'
import { features } from '@/lib/features'
import { getPracticeSchedule } from '@/lib/practice-schedule'

const Footer = async () => {
    const schedule = await getPracticeSchedule()
    return (
        <footer className="text-gray-400" style={{ background: 'radial-gradient(ellipse 80% 60% at 50% 0%, #1a3a4a 0%, #0f2535 30%, #111111 70%)' }}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-10">

                    {/* Brand */}
                    <div className="flex flex-col gap-4">
                        <Image
                            src="/assets/logo.png"
                            alt="Central Florida Claymores RFC"
                            width={150}
                            height={50}
                            className="w-[150px] h-auto brightness-0 invert"
                        />
                        <p className="text-sm leading-relaxed">
                            Orlando&apos;s USA Rugby D3 club.<br />
                            Built by players, for players.
                        </p>
                        <p className="text-sm">
                            <a href="mailto:claymoresrfc@gmail.com" className="text-claymore-blue hover:text-white transition-colors">
                                claymoresrfc@gmail.com
                            </a>
                        </p>
                        <div className="flex gap-4 mt-1">
                            <a href="https://www.facebook.com/claymoresrugby/" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-claymore-blue transition-colors">
                                <FaFacebook size={20} />
                            </a>
                            <a href="https://www.instagram.com/claymoresrugby_/" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-claymore-blue transition-colors">
                                <FaInstagram size={20} />
                            </a>
                        </div>
                        <a
                            href="https://apps.apple.com/us/app/claymores-rfc/id6838888248"
                            className="self-start rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#77c3ef]"
                        >
                            <Image
                                src="/assets/app-store-badge.svg"
                                alt="Download Claymores RFC on the App Store"
                                width={120}
                                height={40}
                                className="h-10 w-auto"
                                unoptimized
                            />
                        </a>
                    </div>

                    {/* Quick Links */}
                    <div>
                        <h3 className="text-white font-claymore text-lg mb-4">Quick Links</h3>
                        <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                            {[
                                { href: '/', label: 'Home' },
                                { href: '/about', label: 'About' },
                                { href: '/claymores', label: 'International Club' },
                                { href: '/team', label: 'Team' },
                                ...(features.coaches ? [{ href: '/coaches', label: 'Coaches' }] : []),
                                { href: '/fixtures', label: 'Fixtures' },
                                { href: '/results', label: 'Results' },
                                { href: '/standings', label: 'Standings' },
                                { href: '/opponents', label: 'Opponents' },
                                { href: '/blog', label: 'News' },
                                { href: '/join', label: 'Join' },
                                { href: '/faq', label: 'FAQ' },
                                { href: '/contact', label: 'Contact' },
                                { href: '/donate', label: 'Donate' },
                                { href: '/privacy', label: 'Privacy' },
                            ].map(({ href, label }) => (
                                <li key={href}>
                                    <Link href={href} className="hover:text-white transition-colors">
                                        {label}
                                    </Link>
                                </li>
                            ))}
                            <li>
                                <a
                                    href="https://tytanrugby.com/collections/claymores-rfc"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="hover:text-white transition-colors"
                                >
                                    Shop ↗
                                </a>
                            </li>
                        </ul>
                    </div>

                    {/* Join CTA */}
                    <div>
                        <h3 className="text-white font-claymore text-lg mb-4">Play Rugby in Orlando</h3>
                        <p className="text-sm leading-relaxed mb-2">
                            No experience needed. We practice every {schedule.weekday} {schedule.time} at {schedule.venueName} in {schedule.venueCity}.
                        </p>
                        <p className="text-xs leading-relaxed mb-4 italic">
                            <Link href="/fixtures" className="hover:text-white transition-colors">
                                {schedule.seasonalNote}
                            </Link>
                        </p>
                        <Link
                            href="/contact"
                            className="inline-block bg-[#77c3ef] text-white font-claymore px-5 py-2 rounded-md hover:bg-[#a0d5f5] transition-colors"
                        >
                            Join the Claymores
                        </Link>
                    </div>

                </div>

                <div className="mt-10 pt-6 border-t border-gray-700/50 text-center text-xs text-gray-600 space-y-1">
                    <p>Central Florida Claymores RFC — {schedule.venueName}, {schedule.venueAddress} — claymoresrfc@gmail.com</p>
                    <p>&copy; {new Date().getFullYear()} Central Florida Claymores RFC. All rights reserved.</p>
                    <p>Apple and the Apple logo are trademarks of Apple Inc. App Store is a service mark of Apple Inc.</p>
                </div>
            </div>
        </footer>
    )
}

export default Footer
