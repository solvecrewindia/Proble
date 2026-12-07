import React, { useEffect, useState } from 'react';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Copy, Plus, Edit, Download, RotateCw, Link as LinkIcon, QrCode } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../shared/context/AuthContext';
import type { Quiz } from '../types';
import { QRCodeModal } from '../components/quiz/QRCodeModal';
import FullScreenLoader from '../../shared/components/FullScreenLoader';

export default function Master() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState('ongoing');
    const [quizzes, setQuizzes] = useState<Quiz[]>([]);
    const [loading, setLoading] = useState(true);

    // QR Code State
    const [qrCodeData, setQrCodeData] = useState<{ url: string; code: string } | null>(null);
    const [stats, setStats] = useState<Record<string, { avgProgress: number }>>({});

    const fetchQuizzes = React.useCallback(async () => {
        if (!user) {
            setLoading(false);
            return;
        }
        setLoading(true);

        try {
            const { data, error } = await supabase
                .from('quizzes')
                .select('*')
                .eq('created_by', user.id)
                .eq('type', 'master')
                .order('created_at', { ascending: false });

            if (error) {
                console.error("Error fetching master quizzes:", error);
            }
            
            if (data) {
                setQuizzes(data);
                
                // Fetch average progress for these quizzes
                const quizIds = data.map(q => q.id);
                if (quizIds.length > 0) {
                    const { data: results } = await supabase
                        .from('quiz_results')
                        .select('quiz_id, percentage')
                        .in('quiz_id', quizIds);

                    if (results) {
                        const newStats: any = {};
                        quizIds.forEach(id => {
                            const qResults = results.filter(r => r.quiz_id === id);
                            newStats[id] = {
                                avgProgress: qResults.length > 0 
                                    ? qResults.reduce((acc, curr) => acc + curr.percentage, 0) / qResults.length 
                                    : 0
                            };
                        });
                        setStats(newStats);
                    }
                }
            }
        } catch (err) {
            console.error("Unexpected error fetching quizzes:", err);
        } finally {
            setLoading(false);
        }
    }, [user]);

    useEffect(() => {
        fetchQuizzes();
    }, [fetchQuizzes]);

    // Live Monitoring State
    const [activeStudents, setActiveStudents] = useState<Record<string, number>>({});

    // Realtime Presence Subscription
    useEffect(() => {
        if (quizzes.length === 0) return;
        // Skip realtime on iOS/Safari (WebSocket is insecure) - polling handles updates
        if (typeof WebSocket === 'undefined') return;

        const channels: any[] = [];
        try {
            quizzes.forEach(quiz => {
                const channel = supabase.channel(`quiz_session:${quiz.id}`, {
                    config: { presence: { key: 'faculty' } }
                });

                channel.on('presence', { event: 'sync' }, () => {
                    try {
                        const state = channel.presenceState();
                        let count = 0;
                        Object.values(state).forEach((presences: any) => {
                            count += presences.length;
                        });
                        setActiveStudents(prev => ({ ...prev, [quiz.id]: count }));
                    } catch (e) {
                        console.warn('Presence state error:', e);
                    }
                }).subscribe();

                channels.push(channel);
            });
        } catch (err) {
            console.warn('Realtime presence subscription failed (non-critical):', err);
        }

        return () => {
            channels.forEach(c => { try { supabase.removeChannel(c); } catch(_) {} });
        };
    }, [quizzes]);

    const [selectedQuizId, setSelectedQuizId] = useState<string | null>(null);
    const [results, setResults] = useState<any[]>([]);
    const [viewingResults, setViewingResults] = useState(false);
    const [refreshingResults, setRefreshingResults] = useState(false);

    const fetchResults = async (quizId: string) => {
        console.log(`[DEBUG] fetchResults called for quizId: ${quizId}`);
        setSelectedQuizId(quizId);
        setViewingResults(true);
        setResults([]); // Clear previous

        try {
            let fetchedResults: any[] = [];
            const { data, error } = await supabase
                .from('quiz_results')
                .select(`
                    *,
                    profiles (username, full_name, name, email, registration_number)
                `)
                .eq('quiz_id', quizId)
                .order('percentage', { ascending: false });

            if (error || !data) {
                // Fallback: fetch separately
                const { data: rawResults } = await supabase
                    .from('quiz_results')
                    .select('*')
                    .eq('quiz_id', quizId)
                    .order('percentage', { ascending: false });

                if (rawResults && rawResults.length > 0) {
                    const studentIds = rawResults.map(r => r.student_id);
                    const { data: profiles } = await supabase
                        .from('profiles')
                        .select('id, username, full_name, name, email, registration_number')
                        .in('id', studentIds);

                    const profileMap = new Map((profiles || []).map(p => [p.id, p]));
                    fetchedResults = rawResults.map(r => ({
                        ...r,
                        profiles: profileMap.get(r.student_id) || null
                    }));
                }
            } else {
                fetchedResults = data;
            }

            console.log(`[DEBUG] Fetched ${fetchedResults.length} results for quiz ${quizId}`);
            setResults(fetchedResults);
        } catch (err) {
            console.error("Unexpected error in fetchResults:", err);
        }
    };

    const downloadResultsAsCSV = () => {
        if (results.length === 0) return;

        // Sort by registration number ascending for the download only
        const sortedResults = [...results].sort((a, b) => {
            const regA = a.profiles?.registration_number || '';
            const regB = b.profiles?.registration_number || '';
            return regA.localeCompare(regB);
        });

        const formatField = (val: any) => `"${String(val ?? '').replace(/"/g, '""')}"`;

        const rows = [
            ['Student Name', 'Reg. No', 'Email', 'Score', 'Total Questions', 'Percentage', 'Date'],
            ...sortedResults.map(res => [
                res.profiles?.name || res.profiles?.full_name || res.profiles?.username || 'Unknown',
                res.profiles?.registration_number || 'N/A',
                res.profiles?.email || 'N/A',
                String(res.score ?? 0),
                String(res.total_questions ?? 'N/A'),
                `${(res.percentage || 0).toFixed(2)}%`,
                res.created_at ? new Date(res.created_at).toLocaleDateString() : 'N/A'
            ])
        ];

        const csvContent = rows.map(r => r.map(formatField).join(",")).join("\r\n");

        const blob = new Blob(["\ufeff" + csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", "quiz_results.csv");
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const handleRetest = async (result: any, studentName: string) => {
        console.log("[DEBUG] handleRetest triggered for:", result);

        if (!result.quiz_id || !result.student_id) {
            alert(`Error: Missing IDs. Quiz: ${result.quiz_id}, Student: ${result.student_id}`);
            return;
        }

        if (!confirm(`Are you sure you want to allow ${studentName} to retake this test? This will delete their current attempt.`)) {
            return;
        }

        try {
            // 1. Delete from quiz_results — use .select() to verify rows were actually deleted
            const { data: deletedResults, error: resultsError } = await supabase
                .from('quiz_results')
                .delete()
                .eq('quiz_id', result.quiz_id)
                .eq('student_id', result.student_id)
                .select();

            console.log("[DEBUG] quiz_results delete response:", { deletedResults, resultsError });

            if (resultsError) {
                console.error("[ERROR] Failed to delete from quiz_results:", resultsError);
                alert("Failed to delete result: " + resultsError.message);
                return;
            }

            if (!deletedResults || deletedResults.length === 0) {
                console.warn("[WARN] quiz_results delete returned 0 rows — RLS may be blocking. Trying RPC fallback...");

                // RLS is blocking the delete. Use an RPC function or direct SQL workaround.
                // Fallback: try deleting by the result's own ID (the row we already know exists)
                const { data: fallbackDeleted, error: fallbackError } = await supabase
                    .from('quiz_results')
                    .delete()
                    .eq('id', result.id)
                    .select();

                console.log("[DEBUG] Fallback delete by id:", { fallbackDeleted, fallbackError });

                if (fallbackError || !fallbackDeleted || fallbackDeleted.length === 0) {
                    alert(
                        `⚠️ Could not reset ${studentName}'s attempt.\n\n` +
                        `This is likely due to database security policies (RLS).\n` +
                        `Please go to your Supabase Dashboard → Table Editor → quiz_results,\n` +
                        `find and manually delete the row for this student, or update the RLS\n` +
                        `policies to allow teachers to delete student results.`
                    );
                    return;
                }
            }

            // 2. Delete from attempts
            const { data: deletedAttempts, error: attemptsError } = await supabase
                .from('attempts')
                .delete()
                .eq('quiz_id', result.quiz_id)
                .eq('student_id', result.student_id)
                .select();

            console.log("[DEBUG] attempts delete response:", { deletedAttempts, attemptsError });

            if (attemptsError) {
                console.error("[ERROR] Failed to clear attempts:", attemptsError);
            }

            alert(`Retest granted for ${studentName}`);
            if (selectedQuizId) fetchResults(selectedQuizId);

        } catch (err: any) {
            console.error("[ERROR] Unexpected error in handleRetest:", err);
            alert("An unexpected error occurred: " + err.message);
        }
    };

    const updateStatus = async (quizId: string, newStatus: Quiz['status']) => {
        console.log(`[DEBUG] updateStatus called for ${quizId} -> ${newStatus}`);

        // 1. Optimistic Update (Immediate UI Feedack)
        setQuizzes(prev => prev.map(q =>
            q.id === quizId ? { ...q, status: newStatus } : q
        ));

        // 2. Update in DB
        const { error } = await supabase
            .from('quizzes')
            .update({ status: newStatus })
            .eq('id', quizId);

        console.log(`[DEBUG] Supabase update result:`, error);

        if (error) {
            console.error(`Failed to update status to ${newStatus}:`, error);
            alert(`Failed to update status: ${error.message}`);
            // Revert by re-fetching
            fetchQuizzes();
            return;
        }

        if (newStatus === 'completed') {
            alert("Test ended successfully.");
        }

        // 3. Broadcast Event
        const eventMap: Record<string, string> = {
            'completed': 'test_ended',
            'paused': 'test_paused',
            'active': 'test_resumed'
        };

        if (eventMap[newStatus] && typeof WebSocket !== 'undefined') {
            try {
                const channel = supabase.channel(`quiz_session:${quizId}`);
                channel.subscribe(async (status) => {
                    if (status === 'SUBSCRIBED') {
                        await channel.send({
                            type: 'broadcast',
                            event: eventMap[newStatus],
                            payload: { at: new Date(), by: 'faculty' }
                        });
                        try { supabase.removeChannel(channel); } catch(_) {}
                    }
                });
            } catch (err) {
                console.warn('Broadcast failed (non-critical):', err);
            }
        }
    };

    const endTest = (id: string) => {
        // alert(`Debug: Clicking End Test for ${id}`);
        // if (confirm("End this test? Code will be invalidated.")) {
        updateStatus(id, 'completed');
        // }
    };
    const pauseTest = (id: string) => updateStatus(id, 'paused');
    const resumeTest = (id: string) => updateStatus(id, 'active');

    const copyCode = (code: string) => {
        navigator.clipboard.writeText(code);
        alert(`Code copied: ${code}`);
    };

    const copyLink = (code: string) => {
        const link = `${window.location.origin}/quiz/${code}`;
        navigator.clipboard.writeText(link);
        alert(`Link copied: ${link}`);
    };

    const handleShowQRCode = (code: string) => {
        const url = `${window.location.origin}/quiz/${code}`;
        setQrCodeData({ url, code });
    };

    const getStatus = (quiz: any) => {
        if (quiz.status === 'completed') return 'completed';
        if (quiz.status === 'draft') return 'scheduled';
        
        const now = new Date();
        const startTime = quiz.settings?.scheduledAt ? new Date(quiz.settings.scheduledAt) : null;
        const endTime = quiz.settings?.validUntil ? new Date(quiz.settings.validUntil) : null;

        if (!startTime || now >= startTime) {
            if (!endTime || now <= endTime) return "ongoing";
        } else {
            return "scheduled";
        }
        return "completed";
    };

    // Filter quizzes based on active tab
    const filteredQuizzes = quizzes.filter(quiz => {
        return getStatus(quiz) === activeTab;
    });

    if (loading) return <FullScreenLoader />;

    return (
        <div className="space-y-6 relative">
            {/* QR Code Modal */}
            {qrCodeData && (
                <QRCodeModal
                    url={qrCodeData.url}
                    code={qrCodeData.code}
                    onClose={() => setQrCodeData(null)}
                />
            )}

            {/* ... (omit results modal checks, keeping existing) ... */}
            {viewingResults && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-surface border border-neutral-300 dark:border-neutral-600 rounded-xl shadow-2xl w-full max-w-3xl max-h-[80vh] flex flex-col">
                        {/* ... result content ... */}
                        <div className="p-6 border-b border-neutral-300 dark:border-neutral-600 flex justify-between items-center">
                            <h2 className="text-xl font-bold text-text flex items-center gap-3">
                                Student Results
                                <Badge variant="secondary" className="bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400">
                                    {results.length} Attended
                                </Badge>
                            </h2>
                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={refreshingResults}
                                    onClick={async () => {
                                        if (!selectedQuizId) return;
                                        setRefreshingResults(true);
                                        await fetchResults(selectedQuizId);
                                        setRefreshingResults(false);
                                    }}
                                >
                                    <RotateCw className={`mr-2 h-4 w-4 ${refreshingResults ? 'animate-spin' : ''}`} />
                                    {refreshingResults ? 'Refreshing...' : 'Refresh'}
                                </Button>
                                <Button variant="outline" size="sm" onClick={downloadResultsAsCSV}>
                                    <Download className="mr-2 h-4 w-4" /> Download Excel
                                </Button>
                                <Button variant="ghost" onClick={() => setViewingResults(false)}>Close</Button>
                            </div>
                        </div>
                        <div className="flex-1 overflow-auto p-6">
                            {results.length === 0 ? (
                                <p className="text-center text-muted">No students have taken this test yet.</p>
                            ) : (
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="border-b border-neutral-300 dark:border-neutral-600 text-muted text-sm uppercase">
                                            <th className="pb-3">Student</th>
                                            <th className="pb-3">Score</th>
                                            <th className="pb-3">Percentage</th>
                                            <th className="pb-3 text-right">Date & Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="text-text">
                                        {results.map((res: any) => (
                                            <tr key={res.id} className="border-b border-neutral-300 dark:border-neutral-600 last:border-0 hover:bg-background/50">
                                                <td className="py-4">
                                                    <div className="font-bold">{res.profiles?.username || 'Unknown'}</div>
                                                    <div className="text-xs text-muted">{res.profiles?.email}</div>
                                                    {res.profiles?.registration_number && (
                                                        <div className="text-xs text-primary font-mono mt-0.5">{res.profiles.registration_number}</div>
                                                    )}
                                                </td>
                                                <td className="py-4 font-mono">{res.score} / {res.total_questions}</td>
                                                <td className="py-4">
                                                    <Badge variant={res.percentage >= 50 ? 'success' : 'danger'}>
                                                        {res.percentage.toFixed(1)}%
                                                    </Badge>
                                                </td>
                                                <td className="py-4 text-right flex items-center justify-end gap-3">
                                                    <span className="text-sm text-muted">
                                                        {new Date(res.created_at).toLocaleDateString()}
                                                    </span>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                                                        onClick={() => handleRetest(res, res.profiles?.username)}
                                                        title="Allow Retest (Delete Result)"
                                                    >
                                                        <RotateCw className="h-4 w-4" />
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-text">Master Tests</h1>
                    <p className="text-muted">Private assessments with secure access codes.</p>
                </div>
                <Button onClick={() => navigate('/faculty/create')}>
                    <Plus className="mr-2 h-4 w-4" /> Create New
                </Button>
            </div>

            {/* Tabs */}
            <div className="flex gap-4 border-b border-neutral-300 dark:border-neutral-600">
                {['ongoing', 'scheduled', 'completed'].map((tab) => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`pb-3 px-1 text-sm font-medium capitalize transition-colors border-b-2 ${activeTab === tab
                            ? 'border-primary text-primary'
                            : 'border-transparent text-muted hover:text-text'
                            }`}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            {/* Content */}
            <div className="grid gap-4">
                {filteredQuizzes.length === 0 ? (
                    <div className="text-center py-12 border-2 border-dashed border-neutral-300 dark:border-neutral-600 rounded-lg">
                        <p className="text-muted">No {activeTab} master tests found.</p>
                        <Button variant="ghost" className="text-primary underline" onClick={() => navigate('/faculty/create')}>Create one now</Button>
                    </div>
                ) : (
                    filteredQuizzes.map(quiz => (
                        <Card key={quiz.id} className="bg-surface border border-neutral-200/80 dark:border-neutral-800 rounded-xl shadow-sm">
                            <CardContent className="p-6">
                                <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                                    <div className="space-y-1.5">
                                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                                            <span className={`font-semibold ${quiz.status === 'paused' ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                                                {quiz.status === 'paused' ? 'Paused' : 'Live'}
                                            </span>
                                            <span>•</span>
                                            <span>Created {new Date(quiz.createdAt || (quiz as any).created_at).toLocaleDateString()}</span>
                                            {quiz.settings?.allowedDomain && (
                                                <>
                                                    <span>•</span>
                                                    <span>{quiz.settings.allowedDomain}</span>
                                                </>
                                            )}
                                        </div>
                                        <h3 className="text-lg font-display font-bold text-text">{quiz.title}</h3>

                                        <div className="text-sm text-muted flex items-center gap-1.5">
                                            <span>Code:</span>
                                            <span className="font-mono font-semibold text-text bg-background border border-neutral-200 dark:border-neutral-800 px-2 py-0.5 rounded text-xs">
                                                {quiz.accessCode || (quiz as any).code}
                                            </span>
                                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => copyCode(quiz.accessCode || (quiz as any).code || '')} title="Copy Code">
                                                <Copy className="h-3.5 w-3.5" />
                                            </Button>
                                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => copyLink(quiz.accessCode || (quiz as any).code || '')} title="Copy Direct Link">
                                                <LinkIcon className="h-3.5 w-3.5" />
                                            </Button>
                                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-primary" onClick={() => handleShowQRCode(quiz.accessCode || (quiz as any).code || '')} title="Show QR Code">
                                                <QrCode className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <Button variant="outline" size="sm" onClick={() => fetchResults(quiz.id)}>
                                            View Results
                                        </Button>
                                        <Button variant="outline" size="sm" onClick={() => navigate(`/faculty/quizzes/${quiz.id}/edit`)}>
                                            <Edit className="h-4 w-4" />
                                        </Button>

                                        {quiz.status !== 'completed' && (
                                            <>
                                                {quiz.status === 'paused' ? (
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        className="text-amber-600 dark:text-amber-400"
                                                        onClick={() => resumeTest(quiz.id)}
                                                    >
                                                        Resume
                                                    </Button>
                                                ) : (
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        className="text-amber-600 dark:text-amber-400"
                                                        onClick={() => pauseTest(quiz.id)}
                                                    >
                                                        Pause
                                                    </Button>
                                                )}

                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="text-red-500 hover:text-red-600"
                                                    onClick={() => endTest(quiz.id)}
                                                >
                                                    End Test
                                                </Button>
                                            </>
                                        )}
                                    </div>
                                </div>

                                <div className="grid grid-cols-3 gap-4 mt-5 pt-4 border-t border-neutral-200/80 dark:border-neutral-800">
                                    <div>
                                        <div className="text-xl font-display font-bold text-text">{activeStudents[quiz.id] || 0}</div>
                                        <div className="text-xs text-muted">Active Students</div>
                                    </div>
                                    <div>
                                        <div className="text-xl font-display font-bold text-text">-</div>
                                        <div className="text-xs text-muted">Flagged Incidents</div>
                                    </div>
                                    <div>
                                        <div className="text-xl font-display font-bold text-text">
                                            {stats[quiz.id]?.avgProgress ? `${stats[quiz.id].avgProgress.toFixed(1)}%` : '0%'}
                                        </div>
                                        <div className="text-xs text-muted">Avg. Progress</div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))
                )}
            </div>
        </div>
    );
}
