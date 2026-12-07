import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Bar, Line } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    PointElement,
    LineElement,
    Filler,
    Title,
    Tooltip,
    Legend,
} from 'chart.js';
import { useAuth } from '../context/AuthContext';

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    PointElement,
    LineElement,
    Filler,
    Title,
    Tooltip,
    Legend
);

export default function Analytics() {
    const [metrics, setMetrics] = useState({
        totalStudents: 0,
        avgScore: 0,
        totalAttempts: 0,
    });
    const [loading, setLoading] = useState(true);
    const [graphData, setGraphData] = useState<any>({
        growth: { labels: [], datasets: [] },
        engagement: { labels: [], datasets: [] }
    });

    const { user: contextUser } = useAuth();

    useEffect(() => {
        const fetchData = async () => {
            const userId = contextUser?.id;
            if (!userId) return;

            // Fetch all results for quizzes created by this faculty (RLS handles the filtering)
            const { data: results, error } = await supabase
                .from('quiz_results')
                .select(`
                    *,
                    quizzes!inner ( title, created_by )
                `)
                .eq('quizzes.created_by', userId)
                .order('created_at', { ascending: true });

            if (error) {
                console.error("Error fetching analytics:", error);
                setLoading(false);
                return;
            }

            if (!results || results.length === 0) {
                setLoading(false);
                return;
            }

            // --- Calculate Metrics ---
            const uniqueStudents = new Set(results.map((r: any) => r.student_id));
            const totalScore = results.reduce((acc: number, r: any) => acc + r.percentage, 0);
            const avg = totalScore / results.length;

            setMetrics({
                totalStudents: uniqueStudents.size,
                avgScore: avg,
                totalAttempts: results.length
            });

            // --- Process Charts ---

            // 1. Student Growth (Attempts over time)
            // Group by Month (YYYY-MM)
            const growthMap: Record<string, number> = {};
            results.forEach((r: any) => {
                const date = new Date(r.created_at);
                const key = date.toLocaleString('default', { month: 'short' }); // e.g. "Dec"
                growthMap[key] = (growthMap[key] || 0) + 1;
            });

            const growthLabels = Object.keys(growthMap);
            const growthValues = Object.values(growthMap);

            // 2. Engagement (Avg Score by Quiz)
            const quizMap: Record<string, { total: number, count: number }> = {};
            results.forEach((r: any) => {
                const title = r.quizzes?.title || 'Unknown Quiz';
                if (!quizMap[title]) quizMap[title] = { total: 0, count: 0 };
                quizMap[title].total += r.percentage;
                quizMap[title].count += 1;
            });

            const quizLabels = Object.keys(quizMap).slice(0, 5); // Top 5
            const quizValues = quizLabels.map(k => quizMap[k].total / quizMap[k].count);

            setGraphData({
                growth: {
                    labels: growthLabels,
                    datasets: [{
                        label: 'Attempts',
                        data: growthValues,
                        borderColor: '#0097b2',
                        backgroundColor: 'rgba(0, 151, 178, 0.12)',
                        borderWidth: 2.5,
                        pointBackgroundColor: '#0097b2',
                        pointBorderColor: '#ffffff',
                        pointBorderWidth: 2,
                        pointRadius: 4,
                        pointHoverRadius: 6,
                        fill: true,
                        tension: 0.4,
                    }]
                },
                engagement: {
                    labels: quizLabels,
                    datasets: [{
                        label: 'Avg Score',
                        data: quizValues.map(v => Math.round(v * 10) / 10),
                        backgroundColor: 'rgba(0, 151, 178, 0.85)',
                        hoverBackgroundColor: '#0097b2',
                        borderRadius: 6,
                        borderSkipped: false,
                        maxBarThickness: 42,
                    }]
                }
            });

            setLoading(false);
        };

        fetchData();
    }, [contextUser?.id]);

    const commonPlugins = {
        legend: { display: false },
        tooltip: {
            backgroundColor: '#0f172a',
            titleColor: '#f8fafc',
            bodyColor: '#e2e8f0',
            padding: 10,
            cornerRadius: 8,
            displayColors: false,
        },
    };

    const lineOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: commonPlugins,
        scales: {
            x: {
                grid: { display: false },
                border: { display: false },
                ticks: { color: '#94a3b8', font: { size: 12 } },
            },
            y: {
                beginAtZero: true,
                grid: { color: 'rgba(148, 163, 184, 0.15)' },
                border: { display: false },
                ticks: { color: '#94a3b8', font: { size: 12 }, precision: 0 },
            },
        },
    };

    const barOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            ...commonPlugins,
            tooltip: {
                ...commonPlugins.tooltip,
                callbacks: {
                    label: (ctx: any) => `Avg Score: ${ctx.parsed.y}%`,
                },
            },
        },
        scales: {
            x: {
                grid: { display: false },
                border: { display: false },
                ticks: {
                    color: '#94a3b8',
                    font: { size: 12 },
                    maxRotation: 0,
                    callback: function (this: any, value: any) {
                        const label = this.getLabelForValue(value) || '';
                        return label.length > 14 ? `${label.slice(0, 14)}…` : label;
                    },
                },
            },
            y: {
                beginAtZero: true,
                max: 100,
                grid: { color: 'rgba(148, 163, 184, 0.15)' },
                border: { display: false },
                ticks: {
                    color: '#94a3b8',
                    font: { size: 12 },
                    stepSize: 25,
                    callback: (value: any) => `${value}%`,
                },
            },
        },
    };

    if (loading) return <div>Loading analytics...</div>;

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-text">Dashboard</h1>
                <p className="text-muted">Overview of your performance and student engagement.</p>
            </div>

            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <Card className="bg-surface border-neutral-300 dark:border-neutral-600">
                    <CardContent className="p-6">
                        <p className="text-sm text-muted">Total Students</p>
                        <h3 className="text-2xl font-bold text-text mt-1">{metrics.totalStudents}</h3>
                    </CardContent>
                </Card>
                <Card className="bg-surface border-neutral-300 dark:border-neutral-600">
                    <CardContent className="p-6">
                        <p className="text-sm text-muted">Average Score</p>
                        <h3 className="text-2xl font-bold text-text mt-1">{metrics.avgScore.toFixed(1)}%</h3>
                    </CardContent>
                </Card>
                <Card className="bg-surface border-neutral-300 dark:border-neutral-600">
                    <CardContent className="p-6">
                        <p className="text-sm text-muted">Total Attempts</p>
                        <h3 className="text-2xl font-bold text-text mt-1">{metrics.totalAttempts}</h3>
                    </CardContent>
                </Card>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="bg-surface border-neutral-300 dark:border-neutral-600">
                    <CardHeader>
                        <CardTitle className="text-text">Assessment Activity</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="h-64">
                            <Line data={graphData.growth} options={lineOptions} />
                        </div>
                    </CardContent>
                </Card>

                <Card className="bg-surface border-neutral-300 dark:border-neutral-600">
                    <CardHeader>
                        <CardTitle className="text-text">Quiz Performance</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="h-64">
                            <Bar data={graphData.engagement} options={barOptions} />
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
