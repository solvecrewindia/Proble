import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

interface Member {
    name: string;
    role: string;
}

const MemberCard = ({ name, role }: Member) => (
    <div className="group w-44 bg-surface rounded-xl shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 border border-neutral-200/80 dark:border-neutral-800 overflow-hidden flex flex-col text-center">
        <div className="w-full h-2 bg-primary/10 dark:bg-primary/15 relative overflow-hidden">
            <div
                className="absolute inset-0 opacity-25 text-primary"
                style={{
                    backgroundImage: 'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)',
                    backgroundSize: '8px 8px',
                }}
            />
        </div>
        <div className="px-4 py-3.5 flex flex-col items-center">
            <h4 className="text-sm font-display font-bold text-text group-hover:text-primary transition-colors whitespace-nowrap overflow-hidden text-ellipsis w-full">
                {name}
            </h4>
            <p className="text-primary font-medium text-xs mt-1">{role}</p>
        </div>
    </div>
);

const AboutUs = () => {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-background font-sans text-text transition-colors duration-200 flex flex-col">
            {/* Hero Banner matching Homepage */}
            <div className="relative py-12 px-5 text-white overflow-hidden">
                <div className="absolute inset-0 bg-primary z-0"></div>
                <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-primary-600 via-primary to-[#00d4ff] opacity-80 z-0"></div>
                <div className="absolute -top-24 -right-24 w-96 h-96 bg-white/20 rounded-full blur-3xl z-0"></div>
                <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-white/10 rounded-full blur-2xl z-0"></div>

                <div className="relative z-10 max-w-7xl px-5 lg:px-8 mx-auto space-y-6">
                    <button
                        onClick={() => navigate('/')}
                        className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white text-sm font-medium transition-all"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back to Home
                    </button>

                    <div className="max-w-3xl space-y-3">
                        <h1 className="text-3xl md:text-4xl font-display font-bold tracking-tight leading-tight">
                            Revolutionizing Education, One Problem at a Time
                        </h1>
                        <p className="text-primary-foreground/90 text-base md:text-lg leading-relaxed">
                            Proble is an advanced educational platform designed to bridge the gap between learning and practice.
                            We empower students with AI-driven insights and Faculty with powerful assessment tools.
                        </p>
                    </div>
                </div>
            </div>

            <main className="flex-1 max-w-7xl w-full mx-auto px-5 lg:px-8 py-10 space-y-12">
                {/* Startup Card */}
                <div className="bg-surface rounded-xl shadow-sm border border-neutral-200/80 dark:border-neutral-800 p-8 md:p-10 relative overflow-hidden">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-8 md:gap-12">
                        <div className="flex-1 space-y-3 text-center md:text-left">
                            <span className="inline-block text-xs font-bold tracking-widest text-primary uppercase">
                                Proudly Built By
                            </span>
                            <h2 className="text-3xl font-display font-bold tracking-tight text-text">
                                Solvecrew
                            </h2>
                            <p className="text-muted text-base leading-relaxed max-w-2xl">
                                Proble is the flagship product of Solvecrew, a forward-thinking startup founded by Esakkimadan M and Tharun.
                                We are dedicated to building innovative software solutions that solve real-world problems and empower the next generation.
                            </p>
                        </div>
                        <div className="shrink-0">
                            <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-sm hover:scale-105 transition-transform duration-300">
                                <img
                                    src="/solvecrew-logo.jpg"
                                    alt="Solvecrew Logo"
                                    className="w-36 md:w-40 h-auto object-contain"
                                    onError={(e) => {
                                        (e.target as HTMLImageElement).style.display = 'none';
                                    }}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Team Section */}
                <div className="space-y-10">
                    {/* Team Lead */}
                    <div className="space-y-4">
                        <h3 className="text-base font-display font-bold text-center text-text">
                            Team Lead
                        </h3>
                        <div className="flex flex-wrap justify-center gap-4">
                            <MemberCard name="Esakkimadan M" role="Team Lead" />
                        </div>
                    </div>

                    {/* Developers & Marketing Side-by-Side */}
                    <div className="flex flex-wrap justify-center items-start gap-8 lg:gap-12">
                        {/* Developers */}
                        <div className="space-y-4">
                            <h3 className="text-base font-display font-bold text-center text-text">
                                Developers
                            </h3>
                            <div className="flex flex-wrap justify-center gap-4">
                                <MemberCard name="Tharun" role="Lead Developer" />
                                <MemberCard name="Pugal" role="Developer" />
                                <MemberCard name="Sundar" role="Developer" />
                            </div>
                        </div>

                        {/* Marketing */}
                        <div className="space-y-4">
                            <h3 className="text-base font-display font-bold text-center text-text">
                                Marketing
                            </h3>
                            <div className="flex flex-wrap justify-center gap-4">
                                <MemberCard name="Aarya" role="Marketing" />
                            </div>
                        </div>
                    </div>

                    {/* Contributors */}
                    <div className="space-y-4">
                        <h3 className="text-base font-display font-bold text-center text-text">
                            Contributors
                        </h3>
                        <div className="flex flex-wrap justify-center gap-4">
                            <MemberCard name="Nithil" role="Contributor" />
                            <MemberCard name="Surjith" role="Contributor" />
                            <MemberCard name="Harix" role="Contributor" />
                            <MemberCard name="Bharth" role="Contributor" />
                            <MemberCard name="Santhosh" role="Contributor" />
                        </div>
                    </div>
                </div>
            </main>

            <footer className="p-5 text-muted mt-10 border-t border-gray-100 dark:border-white/5 flex flex-row items-center justify-center gap-6">
                <p>© {new Date().getFullYear()} Proble</p>
                <button onClick={() => navigate('/')} className="text-sm hover:text-primary transition-colors">
                    Home
                </button>
            </footer>
        </div>
    );
};

export default AboutUs;
