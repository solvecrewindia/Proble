import { Input } from '../ui/Input';
import { Sparkles, Key, Bot } from 'lucide-react';

export function StepMetadata({ data, update }: any) {
    const isOriginals = data.type === 'originals' || data.settings?.category?.toUpperCase() === 'ORIGINALS' || data.settings?.category?.toUpperCase() === 'PROBLE ORIGINALS';

    return (
        <div className="space-y-6">
            <div className="space-y-4">
                <h2 className="text-xl font-semibold text-text">Quiz Details</h2>
                <p className="text-sm text-muted">Basic information about the assessment.</p>
            </div>

            <div className="space-y-4">
                <Input
                    label="Quiz Title"
                    placeholder="e.g. Midterm Examination Fall 2024"
                    value={data.title || ''}
                    onChange={(e) => update({ title: e.target.value })}
                />

                <div className="space-y-1.5">
                    <label className="text-sm font-medium text-text">Description</label>
                    <textarea
                        className="flex min-h-[100px] w-full rounded-xl border border-neutral-300 dark:border-neutral-600 bg-background px-3 py-2 text-sm placeholder:text-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 text-text"
                        placeholder="Enter instructions or description..."
                        value={data.description || ''}
                        onChange={(e) => update({ description: e.target.value })}
                    />
                </div>

                {/* Proble Originals Evaluation Mode Selector */}
                {isOriginals && (
                    <div className="p-4 rounded-2xl border-2 border-primary/20 bg-primary/5 dark:bg-primary/10 space-y-3">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <div className="p-2 rounded-xl bg-primary text-white shadow-sm">
                                    {data.settings?.useKeywords ? <Key className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
                                </div>
                                <div>
                                    <h4 className="text-sm font-bold text-text flex items-center gap-2">
                                        {data.settings?.useKeywords ? 'Manual Keyword Matching' : 'AI Reason Evaluation (Automated)'}
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-primary/20 text-primary">
                                            Proble Originals Only
                                        </span>
                                    </h4>
                                    <p className="text-xs text-muted">
                                        {data.settings?.useKeywords
                                            ? 'Admin provides required keywords per question. System checks if student reasoning contains keywords.'
                                            : 'AI evaluates student answers and reasoning upon test submission, awarding full/half marks. No keywords required.'}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3 bg-background dark:bg-neutral-800/80 p-1.5 px-3 rounded-xl border border-neutral-200 dark:border-neutral-700">
                                <span className="text-xs font-semibold text-muted">Use Keywords</span>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={data.settings?.useKeywords || false}
                                        onChange={(e) => update({
                                            settings: {
                                                ...data.settings,
                                                useKeywords: e.target.checked,
                                                evaluationMode: e.target.checked ? 'keywords' : 'ai'
                                            }
                                        })}
                                        className="sr-only peer"
                                    />
                                    <div className="w-11 h-6 bg-neutral-300 peer-focus:outline-none rounded-full peer dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                                </label>
                            </div>
                        </div>

                        {!data.settings?.useKeywords ? (
                            <div className="flex items-center gap-2 text-[11px] text-primary/80 bg-primary/10 rounded-lg p-2.5 font-medium">
                                <Bot className="w-4 h-4 shrink-0" />
                                <span>AI evaluation is active. In question creation, you do not need to provide keywords. Students will be asked to justify their answers, and AI will evaluate the quality of their explanations.</span>
                            </div>
                        ) : (
                            <div className="flex items-center gap-2 text-[11px] text-amber-600 dark:text-amber-400 bg-amber-500/10 rounded-lg p-2.5 font-medium">
                                <Key className="w-4 h-4 shrink-0" />
                                <span>Keyword mode is active. Remember to specify required keywords for questions in the Questions step.</span>
                            </div>
                        )}
                    </div>
                )}

                {/* Toggles configuration */}
                <div className="pt-2 space-y-3">
                    <label className="block text-sm font-medium text-text">Assessment Options</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {/* Allow Retakes - Only for Global Tests */}
                        {data.type !== 'master' && (
                            <button
                                type="button"
                                onClick={() => update({
                                    settings: { ...data.settings, allowRetake: !(data.settings?.allowRetake || false) }
                                })}
                                className="flex items-center justify-between p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-background hover:border-primary/40 transition-colors text-left"
                            >
                                <div>
                                    <p className="text-sm font-medium text-text">Allow Retakes</p>
                                    <p className="text-xs text-muted">Students can attempt multiple times</p>
                                </div>
                                <div className={`w-9 h-5 rounded-full relative transition-colors shrink-0 ${data.settings?.allowRetake ? 'bg-primary' : 'bg-neutral-300 dark:bg-neutral-700'}`}>
                                    <div className={`absolute top-1 left-1 w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${data.settings?.allowRetake ? 'translate-x-4' : 'translate-x-0'}`} />
                                </div>
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={() => update({
                                settings: { ...data.settings, showPercentage: !(data.settings?.showPercentage ?? true) }
                            })}
                            className="flex items-center justify-between p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-background hover:border-primary/40 transition-colors text-left"
                        >
                            <div>
                                <p className="text-sm font-medium text-text">Show Score</p>
                                <p className="text-xs text-muted">Display percentage after submission</p>
                            </div>
                            <div className={`w-9 h-5 rounded-full relative transition-colors shrink-0 ${(data.settings?.showPercentage ?? true) ? 'bg-primary' : 'bg-neutral-300 dark:bg-neutral-700'}`}>
                                <div className={`absolute top-1 left-1 w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${(data.settings?.showPercentage ?? true) ? 'translate-x-4' : 'translate-x-0'}`} />
                            </div>
                        </button>

                        <button
                            type="button"
                            onClick={() => update({
                                settings: { ...data.settings, showAnswers: !(data.settings?.showAnswers ?? true) }
                            })}
                            className="flex items-center justify-between p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-background hover:border-primary/40 transition-colors text-left"
                        >
                            <div>
                                <p className="text-sm font-medium text-text">Show Correct Answers</p>
                                <p className="text-xs text-muted">Include answer key in review</p>
                            </div>
                            <div className={`w-9 h-5 rounded-full relative transition-colors shrink-0 ${(data.settings?.showAnswers ?? true) ? 'bg-primary' : 'bg-neutral-300 dark:bg-neutral-700'}`}>
                                <div className={`absolute top-1 left-1 w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${(data.settings?.showAnswers ?? true) ? 'translate-x-4' : 'translate-x-0'}`} />
                            </div>
                        </button>

                        {/* Organization Restriction */}
                        <button
                            type="button"
                            onClick={() => {
                                if (data.settings?.allowedDomain) {
                                    update({ settings: { ...data.settings, allowedDomain: null } });
                                } else {
                                    update({ settings: { ...data.settings, allowedDomain: 'srmist.edu.in' } });
                                }
                            }}
                            className="flex items-center justify-between p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-background hover:border-primary/40 transition-colors text-left"
                        >
                            <div>
                                <p className="text-sm font-medium text-text">Restrict to Organization</p>
                                <p className="text-xs text-muted">
                                    {data.settings?.allowedDomain ? 'Restricted to @srmist.edu.in' : 'Only SRMIST emails can join'}
                                </p>
                            </div>
                            <div className={`w-9 h-5 rounded-full relative transition-colors shrink-0 ${data.settings?.allowedDomain ? 'bg-primary' : 'bg-neutral-300 dark:bg-neutral-700'}`}>
                                <div className={`absolute top-1 left-1 w-3 h-3 bg-white rounded-full shadow-sm transition-transform ${data.settings?.allowedDomain ? 'translate-x-4' : 'translate-x-0'}`} />
                            </div>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
