import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, GraduationCap, MonitorPlay } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../shared/context/AuthContext';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const StudentDashboard = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        completed: 0,
        badges: 0,
        hours: 0,
        streak: 0
    });
    const [activityData, setActivityData] = useState<any[]>([]);
    const [recentActivity, setRecentActivity] = useState<any[]>([]);
    const [moduleStats, setModuleStats] = useState({
        placement: { total: 0, completed: 0 },
        srmist: { total: 0, completed: 0 },
        nptel: { total: 0, completed: 0 }
    });

    useEffect(() => {
        const fetchDashboardData = async () => {
            if (!user) return;

            try {
                // 1. Fetch Quiz Results
                const { data: results, error } = await supabase
                    .from('quiz_results')
                    .select('*, quizzes(title, settings)')
                    .eq('student_id', user.id)
                    .order('created_at', { ascending: false });

                if (error) throw error;

                if (results) {
                    // --- Stats Calculation ---

                    // 1. Completed
                    const completed = results.length;

                    // 2. Badges (Threshold: 75% score)
                    const badges = results.filter(r => r.percentage >= 75).length;

                    // 3. Study Hours (Estimate: Quiz Duration or 15mins default * count)
                    // Note: 'settings' is jsonb, typically has 'duration' in minutes
                    const totalMinutes = results.reduce((acc, curr) => {
                        const duration = curr.quizzes?.settings?.duration || 15; // default 15 mins if null
                        return acc + parseInt(duration);
                    }, 0);
                    const hours = Math.round(totalMinutes / 60 * 10) / 10; // 1 decimal place

                    // 4. Streak
                    // Get unique dates
                    const dates = [...new Set(results.map(r => new Date(r.created_at).toISOString().split('T')[0]))].sort().reverse();
                    let streak = 0;
                    if (dates.length > 0) {
                        const today = new Date().toISOString().split('T')[0];
                        const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

                        // Check if active today or yesterday to start streak
                        if (dates[0] === today || dates[0] === yesterday) {
                            streak = 1;
                            let currentDate = new Date(dates[0]);

                            for (let i = 1; i < dates.length; i++) {
                                const prevDate = new Date(currentDate);
                                prevDate.setDate(prevDate.getDate() - 1);
                                const prevDateString = prevDate.toISOString().split('T')[0];

                                if (dates[i] === prevDateString) {
                                    streak++;
                                    currentDate = prevDate;
                                } else {
                                    break;
                                }
                            }
                        }
                    }

                    setStats({ completed, badges, hours, streak });

                    // --- Chart Data (Last 7 Days) ---
                    const chartMap = new Map();
                    // Initialize last 7 days
                    for (let i = 6; i >= 0; i--) {
                        const d = new Date();
                        d.setDate(d.getDate() - i);
                        const dateStr = d.toISOString().split('T')[0];
                        chartMap.set(dateStr, { date: d.toLocaleDateString('en-US', { weekday: 'short' }), score: 0, count: 0 });
                    }

                    results.forEach(r => {
                        const dateStr = new Date(r.created_at).toISOString().split('T')[0];
                        if (chartMap.has(dateStr)) {
                            const entry = chartMap.get(dateStr);
                            entry.score += r.percentage;
                            entry.count += 1;
                        }
                    });

                    const chartData = Array.from(chartMap.values()).map(item => ({
                        name: item.date,
                        score: item.count > 0 ? Math.round(item.score / item.count) : 0
                    }));
                    setActivityData(chartData);

                    setRecentActivity(results.slice(0, 5).map(r => ({
                        id: r.id,
                        quiz: r.quizzes?.title || 'Unknown Quiz',
                        score: r.score,
                        total: r.total_questions,
                        percentage: Math.round(r.percentage),
                        date: new Date(r.created_at).toLocaleDateString()
                    })));

                    // --- Module Stats ---
                    // Fetch total active quizzes for each module type
                    const { data: qCounts } = await supabase
                        .from('quizzes')
                        .select('type')
                        .in('type', ['placement', 'srmist', 'nptel'])
                        .in('status', ['active', 'scheduled']);

                    const totals = {
                        placement: qCounts?.filter(q => q.type === 'placement').length || 0,
                        srmist: qCounts?.filter(q => q.type === 'srmist').length || 0,
                        nptel: qCounts?.filter(q => q.type === 'nptel').length || 0
                    };

                    const moduleCompletions = {
                        placement: results.filter(r => r.quizzes?.type === 'placement').length,
                        srmist: results.filter(r => r.quizzes?.type === 'srmist').length,
                        nptel: results.filter(r => r.quizzes?.type === 'nptel').length
                    };

                    setModuleStats({
                        placement: { total: totals.placement, completed: moduleCompletions.placement },
                        srmist: { total: totals.srmist, completed: moduleCompletions.srmist },
                        nptel: { total: totals.nptel, completed: moduleCompletions.nptel }
                    });
                }
            } catch (err) {
                console.error("Error fetching dashboard data:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchDashboardData();
    }, [user]);

    const statCards = [
        { label: 'Quizzes Completed', value: stats.completed },
        { label: 'Badges Earned', value: stats.badges },
        { label: 'Study Hours', value: `${stats.hours}h` },
        { label: 'Current Streak', value: `${stats.streak} Days` },
    ];

    if (loading) return <div className="p-12 text-center text-muted font-sans">Loading metrics...</div>;

    return (
        <div className="min-h-screen bg-background font-sans text-text transition-colors duration-200 flex flex-col">
            {/* Hero Banner matching Homepage */}
            <div className="relative py-10 px-5 text-white overflow-hidden">
                <div className="absolute inset-0 bg-primary z-0"></div>
                <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-primary-600 via-primary to-[#00d4ff] opacity-80 z-0"></div>
                <div className="absolute -top-24 -right-24 w-96 h-96 bg-white/20 rounded-full blur-3xl z-0"></div>
                <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-white/10 rounded-full blur-2xl z-0"></div>

                <div className="relative z-10 max-w-7xl px-5 lg:px-8 mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-display font-bold tracking-tight">Dashboard</h1>
                        <p className="text-primary-foreground/90 text-base mt-1">Track your progress and achievements.</p>
                    </div>
                </div>
            </div>

            <main className="flex-1 max-w-7xl w-full mx-auto px-5 lg:px-8 py-8 space-y-8">
                {/* Stat Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {statCards.map((stat, index) => (
                        <div
                            key={index}
                            className="group bg-surface rounded-xl shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 border border-neutral-200/80 dark:border-neutral-800 p-5 flex flex-col justify-center"
                        >
                            <p className="text-2xl font-display font-bold text-text">{stat.value}</p>
                            <p className="text-xs font-medium text-muted mt-0.5">{stat.label}</p>
                        </div>
                    ))}
                </div>

                {/* Charts & Activity */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Activity Chart */}
                    <div className="bg-surface rounded-xl shadow-sm border border-neutral-200/80 dark:border-neutral-800 p-6 flex flex-col">
                        <h3 className="text-lg font-display font-bold text-text mb-6">Average Performance (Last 7 Days)</h3>
                        <div className="h-64 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={activityData}>
                                    <defs>
                                        <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#0097b2" stopOpacity={0.3} />
                                            <stop offset="100%" stopColor="#0097b2" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#333" opacity={0.15} />
                                    <XAxis
                                        dataKey="name"
                                        tick={{ fill: '#888', fontSize: 12 }}
                                        axisLine={false}
                                        tickLine={false}
                                        dy={10}
                                    />
                                    <YAxis
                                        tick={{ fill: '#888', fontSize: 12 }}
                                        axisLine={false}
                                        tickLine={false}
                                        domain={[0, 100]}
                                    />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', borderRadius: '8px', color: '#fff' }}
                                        itemStyle={{ color: '#fff' }}
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="score"
                                        stroke="#0097b2"
                                        strokeWidth={3}
                                        fillOpacity={1}
                                        fill="url(#colorScore)"
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Recent Activity List */}
                    <div className="bg-surface rounded-xl shadow-sm border border-neutral-200/80 dark:border-neutral-800 p-6 flex flex-col">
                        <h3 className="text-lg font-display font-bold text-text mb-6">Recent Activity</h3>
                        <div className="space-y-3">
                            {recentActivity.length > 0 ? (
                                recentActivity.slice(0, 4).map((activity) => (
                                    <div
                                        key={activity.id}
                                        className="flex items-center justify-between p-4 rounded-xl bg-background border border-neutral-200/70 dark:border-neutral-800 hover:border-primary/40 transition-all"
                                    >
                                        <div>
                                            <p className="font-semibold text-text text-sm">{activity.quiz}</p>
                                            <p className="text-xs text-muted">{activity.date}</p>
                                        </div>
                                        <div className="text-right">
                                            <span className={`text-sm font-bold ${activity.percentage >= 80 ? 'text-green-500' : 'text-text'}`}>
                                                {activity.percentage}%
                                            </span>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="text-center text-muted py-10 text-sm">No recent activity found.</div>
                            )}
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

export default StudentDashboard;
