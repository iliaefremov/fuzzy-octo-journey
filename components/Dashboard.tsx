
import React, { useMemo, useState } from 'react';
import type { SubjectGrade } from '../types';
import BottomSheet from './BottomSheet';
import { getSubjectIcon, getAvgGradeColor } from '../utils/helpers';

// --- Types ---

interface StudentSubjectStats {
    studentId: string;
    studentName: string;
    avgScore: number | null;
    grades: SubjectGrade[];
    absences: SubjectGrade[];
}

interface SubjectAggregatedData {
    subjectName: string;
    groupAvg: number | null;
    totalAbsences: number;
    students: StudentSubjectStats[];
    topMissedTopics: { topic: string; count: number }[];
}

interface SubjectAnalyticsStats {
    avgScore: number | null;
    gradeCount: number;
    absences: number;
}

interface StudentAnalytics {
  id: string;
  name: string;
  overallAvgScore: number | null;
  rank: number;
  totalAbsences: number;
  subjects: Record<string, SubjectAnalyticsStats>;
}

// --- Components ---

const SortButton: React.FC<{ label: string; active: boolean; direction: 'asc' | 'desc'; onClick: () => void }> = ({ label, active, direction, onClick }) => (
    <button 
        onClick={onClick}
        className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
            active 
            ? 'bg-accent text-white shadow-md' 
            : 'bg-white/50 dark:bg-white/10 text-text-secondary dark:text-dark-text-secondary hover:bg-white/80 dark:hover:bg-white/20'
        }`}
    >
        {label}
        {active && (
            <i className={`ph-bold ${direction === 'asc' ? 'ph-arrow-up' : 'ph-arrow-down'}`}></i>
        )}
    </button>
);


// --- Views ---

// 1. Subject Detail View (The "Detailed" Analytics)
const SubjectDetailSheet: React.FC<{ data: SubjectAggregatedData | null; isOpen: boolean; onClose: () => void }> = ({ data, isOpen, onClose }) => {
    const [sortConfig, setSortConfig] = useState<{ key: 'name' | 'score' | 'absences'; direction: 'asc' | 'desc' }>({ key: 'absences', direction: 'desc' });
    const [expandedStudentId, setExpandedStudentId] = useState<string | null>(null);

    if (!data) return null;

    const sortedStudents = [...data.students].sort((a, b) => {
        let comparison = 0;
        if (sortConfig.key === 'name') {
             comparison = a.studentName.localeCompare(b.studentName);
        } else if (sortConfig.key === 'score') {
            const scoreA = a.avgScore ?? -1;
            const scoreB = b.avgScore ?? -1;
            comparison = scoreA - scoreB;
        } else if (sortConfig.key === 'absences') {
            comparison = a.absences.length - b.absences.length;
        }
        return sortConfig.direction === 'asc' ? comparison : -comparison;
    });

    const handleSort = (key: 'name' | 'score' | 'absences') => {
        setSortConfig(prev => ({
            key,
            direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc'
        }));
    };

    return (
        <BottomSheet isOpen={isOpen} onClose={onClose} title={data.subjectName}>
            <div className="space-y-6 pb-10">
                {/* Header Stats */}
                <div className="grid grid-cols-2 gap-3">
                    <div className="bg-blue-500/10 dark:bg-blue-500/20 p-4 rounded-2xl border border-blue-500/20 text-center">
                         <p className="text-xs text-blue-800 dark:text-blue-300 font-bold uppercase opacity-70">Средний балл группы</p>
                         <p className="text-3xl font-bold text-blue-600 dark:text-blue-400 mt-1">{data.groupAvg?.toFixed(2) ?? '–'}</p>
                    </div>
                    <div className="bg-red-500/10 dark:bg-red-500/20 p-4 rounded-2xl border border-red-500/20 text-center">
                         <p className="text-xs text-red-800 dark:text-red-300 font-bold uppercase opacity-70">Всего пропусков</p>
                         <p className="text-3xl font-bold text-red-600 dark:text-red-400 mt-1">{data.totalAbsences}</p>
                    </div>
                </div>

                {/* Top Missed Topics */}
                {data.topMissedTopics.length > 0 && (
                    <div className="bg-white/40 dark:bg-dark-secondary/50 backdrop-blur-sm p-4 rounded-2xl border border-white/20 dark:border-white/10">
                        <h4 className="text-sm font-bold text-text-primary dark:text-dark-text-primary mb-3 flex items-center gap-2">
                            <i className="ph-fill ph-warning text-orange-500"></i>
                            Часто пропускаемые темы
                        </h4>
                        <div className="space-y-2">
                            {data.topMissedTopics.map((item, idx) => (
                                <div key={idx} className="flex justify-between items-center text-xs">
                                    <span className="text-text-primary dark:text-dark-text-primary truncate flex-1 pr-2">{item.topic}</span>
                                    <span className="font-bold text-red-500 bg-red-100 dark:bg-red-900/30 px-2 py-0.5 rounded-full whitespace-nowrap">
                                        {item.count} {item.count === 1 ? 'пропуск' : 'пропуска'}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Student Roster */}
                <div>
                    <div className="flex items-center justify-between mb-3">
                        <h4 className="font-bold text-text-primary dark:text-dark-text-primary">Список студентов</h4>
                        <div className="flex gap-1">
                            <SortButton label="Балл" active={sortConfig.key === 'score'} direction={sortConfig.direction} onClick={() => handleSort('score')} />
                            <SortButton label="Пропуски" active={sortConfig.key === 'absences'} direction={sortConfig.direction} onClick={() => handleSort('absences')} />
                        </div>
                    </div>

                    <div className="space-y-2">
                        {sortedStudents.map(student => {
                            const hasAbsences = student.absences.length > 0;
                            const isExpanded = expandedStudentId === student.studentId;
                            
                            return (
                                <div 
                                    key={student.studentId} 
                                    onClick={() => hasAbsences ? setExpandedStudentId(isExpanded ? null : student.studentId) : null}
                                    className={`
                                        bg-white/40 dark:bg-dark-secondary/50 backdrop-blur-sm rounded-xl border border-white/20 dark:border-white/10 overflow-hidden transition-all duration-300
                                        ${hasAbsences ? 'cursor-pointer hover:bg-white/60 dark:hover:bg-dark-secondary/70' : ''}
                                    `}
                                >
                                    <div className="p-3 flex items-center justify-between">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${student.absences.length > 4 ? 'bg-red-100 text-red-600 dark:bg-red-900/50 dark:text-red-300' : 'bg-gray-100 text-gray-600 dark:bg-slate-700 dark:text-slate-300'}`}>
                                                {student.studentName.charAt(0)}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-sm font-bold text-text-primary dark:text-dark-text-primary truncate">{student.studentName}</p>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2">
                                             <div className={`px-2 py-1 rounded-lg text-xs font-bold ${getAvgGradeColor(student.avgScore)}`}>
                                                {student.avgScore?.toFixed(2) ?? '-'}
                                             </div>
                                             {hasAbsences ? (
                                                <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300 text-xs font-bold border border-red-200 dark:border-red-800/50">
                                                    <span>{student.absences.length}</span>
                                                    <i className={`ph-bold ph-caret-down transition-transform ${isExpanded ? 'rotate-180' : ''}`}></i>
                                                </div>
                                             ) : (
                                                 <div className="w-8 text-center text-xs text-green-600 dark:text-green-400">
                                                     <i className="ph-bold ph-check"></i>
                                                 </div>
                                             )}
                                        </div>
                                    </div>

                                    {/* Expanded Absences Details */}
                                    {isExpanded && hasAbsences && (
                                        <div className="bg-red-50/50 dark:bg-red-900/10 border-t border-red-100 dark:border-white/5 px-3 py-2 animate-fade-in">
                                            <p className="text-[10px] font-bold uppercase text-red-500 mb-2 tracking-wider">Пропущенные темы:</p>
                                            <ul className="space-y-1.5">
                                                {student.absences.map((ab, idx) => (
                                                    <li key={idx} className="flex items-start gap-2 text-xs text-text-secondary dark:text-dark-text-secondary">
                                                        <span className="font-mono opacity-70 whitespace-nowrap">{new Date(ab.date).toLocaleDateString('ru-RU', {day: '2-digit', month:'2-digit'})}</span>
                                                        <span className="font-medium text-text-primary dark:text-dark-text-primary">{ab.topic}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </BottomSheet>
    );
};


// 2. Subjects Overview Grid
const SubjectsView: React.FC<{ allGrades: SubjectGrade[] }> = ({ allGrades }) => {
    const [selectedSubject, setSelectedSubject] = useState<SubjectAggregatedData | null>(null);

    // Calculate aggregated data for all subjects
    const subjectsData = useMemo(() => {
        const uniqueSubjects = Array.from(new Set(allGrades.map(g => g.subject))).sort();
        const userIds: string[] = Array.from(new Set(allGrades.map(g => g.user_id)));

        return uniqueSubjects.map(subjectName => {
            const subjectGrades = allGrades.filter(g => g.subject === subjectName);
            
            // Calculate top missed topics
            const absenceCounts: Record<string, number> = {};
            subjectGrades.filter(g => g.score === 'н').forEach(g => {
                absenceCounts[g.topic] = (absenceCounts[g.topic] || 0) + 1;
            });
            
            const topMissedTopics = Object.entries(absenceCounts)
                .map(([topic, count]) => ({ topic, count }))
                .sort((a, b) => b.count - a.count)
                .slice(0, 3);

            const studentsStats: StudentSubjectStats[] = userIds.map(uid => {
                const sGrades = subjectGrades.filter(g => g.user_id === uid);
                const sAbsences = sGrades.filter(g => g.score === 'н');
                const avg = sGrades.find(g => g.avg_score !== undefined)?.avg_score ?? null;
                const name = sGrades[0]?.user_name || 'Неизвестный';
                return {
                    studentId: uid,
                    studentName: name,
                    avgScore: avg,
                    grades: sGrades,
                    absences: sAbsences
                };
            }).filter(s => s.grades.length > 0); // Only students with grades in this subject

            const studentsWithAvg = studentsStats.filter(s => s.avgScore !== null);
            const groupAvg = studentsWithAvg.length > 0 
                ? studentsWithAvg.reduce((acc, s) => acc + (s.avgScore || 0), 0) / studentsWithAvg.length 
                : null;
            
            const totalAbsences = studentsStats.reduce((acc, s) => acc + s.absences.length, 0);

            return {
                subjectName,
                groupAvg: groupAvg,
                totalAbsences,
                students: studentsStats,
                topMissedTopics
            };
        });
    }, [allGrades]);

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3">
                {subjectsData.map((subject) => (
                    <div 
                        key={subject.subjectName}
                        onClick={() => setSelectedSubject(subject)}
                        className="bg-white/40 dark:bg-dark-secondary/50 backdrop-blur-3xl border border-white/30 dark:border-white/10 shadow-soft dark:shadow-dark-soft rounded-2xl p-3 cursor-pointer hover:bg-white/60 dark:hover:bg-dark-secondary/70 transition-all duration-300 flex items-center gap-3"
                    >
                        {/* Icon */}
                        <div className="flex-shrink-0 w-10 h-10 rounded-full bg-accent/10 dark:bg-accent/20 flex items-center justify-center text-accent dark:text-dark-accent">
                             <i className={`ph-duotone ${getSubjectIcon(subject.subjectName)} text-2xl`}></i>
                        </div>

                        {/* Content */}
                        <div className="flex-grow min-w-0">
                            <h3 className="font-bold text-sm text-text-primary dark:text-dark-text-primary truncate">{subject.subjectName}</h3>
                            <div className="flex items-center gap-2 mt-1">
                                 <div className={`text-xs font-bold px-2 py-0.5 rounded-md flex items-center gap-1 ${subject.groupAvg && subject.groupAvg >= 4 ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'}`}>
                                    <i className="ph-bold ph-chart-bar"></i>
                                    {subject.groupAvg?.toFixed(2) ?? '-'}
                                 </div>
                                 {subject.totalAbsences > 0 && (
                                     <div className="text-xs font-bold px-2 py-0.5 rounded-md bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 flex items-center gap-1">
                                        <i className="ph-bold ph-warning"></i>
                                        {subject.totalAbsences}
                                     </div>
                                 )}
                            </div>
                        </div>

                        {/* Chevron */}
                        <div className="flex-shrink-0 text-text-secondary dark:text-dark-text-secondary opacity-50">
                            <i className="ph-bold ph-caret-right"></i>
                        </div>
                    </div>
                ))}
            </div>

            <SubjectDetailSheet 
                data={selectedSubject} 
                isOpen={!!selectedSubject} 
                onClose={() => setSelectedSubject(null)} 
            />
        </div>
    );
};

// 3. Student Analytics Card
const StudentAnalyticsCard: React.FC<{ student: StudentAnalytics }> = ({ student }) => {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div className="bg-white/40 dark:bg-dark-secondary/50 backdrop-blur-sm rounded-2xl border border-white/20 dark:border-white/10 shadow-soft dark:shadow-dark-soft overflow-hidden transition-all duration-300">
             <div 
                onClick={() => setIsOpen(!isOpen)}
                className="p-4 flex items-center justify-between cursor-pointer hover:bg-white/40 dark:hover:bg-white/5"
            >
                <div className="flex items-center gap-3 min-w-0">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-accent text-white flex items-center justify-center font-bold text-sm shadow-lg">
                        {student.rank}
                    </div>
                    <div className="min-w-0">
                        <p className="font-bold text-text-primary dark:text-dark-text-primary truncate">{student.name}</p>
                    </div>
                </div>
                
                <div className="flex items-center gap-2">
                    <div className={`px-2.5 py-1 rounded-lg text-sm font-bold ${getAvgGradeColor(student.overallAvgScore)}`}>
                        {student.overallAvgScore?.toFixed(2) ?? '-'}
                    </div>
                    {student.totalAbsences > 0 && (
                        <div className="px-2.5 py-1 rounded-lg bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300 text-sm font-bold border border-red-200 dark:border-red-800/50 flex items-center gap-1">
                             <span>{student.totalAbsences}</span>
                             <i className="ph-bold ph-warning"></i>
                        </div>
                    )}
                     <i className={`ph-bold ph-caret-down text-text-secondary dark:text-dark-text-secondary transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}></i>
                </div>
            </div>

            {isOpen && (
                <div className="px-4 pb-4 pt-1 space-y-2 border-t border-white/10 dark:border-white/5 bg-white/30 dark:bg-dark-secondary/30">
                     {Object.entries(student.subjects).sort(([,a], [,b]) => (b as SubjectAnalyticsStats).absences - (a as SubjectAnalyticsStats).absences).map(([subject, rawData]) => {
                         const data = rawData as SubjectAnalyticsStats;
                         return (
                             <div key={subject} className="flex items-center justify-between py-2 border-b border-white/10 dark:border-white/5 last:border-0">
                                 <span className="text-sm font-medium text-text-primary dark:text-dark-text-primary truncate pr-2 flex-1">{subject}</span>
                                 <div className="flex items-center gap-2">
                                     <span className={`text-xs font-bold px-2 py-0.5 rounded-md ${getAvgGradeColor(data.avgScore)}`}>
                                         {data.avgScore?.toFixed(2) ?? '-'}
                                     </span>
                                     {data.absences > 0 ? (
                                         <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/50">
                                             {data.absences} н
                                         </span>
                                     ) : (
                                          <span className="w-6 text-center">
                                            <i className="ph-bold ph-check text-green-500 text-xs"></i>
                                          </span>
                                     )}
                                 </div>
                             </div>
                         );
                     })}
                </div>
            )}
        </div>
    );
};


// 4. Students List View
const StudentsView: React.FC<{ allGrades: SubjectGrade[] }> = ({ allGrades }) => {
    const studentsAnalytics = useMemo<StudentAnalytics[]>(() => {
        const gradesByUser: Record<string, SubjectGrade[]> = {};
        
        allGrades.forEach(g => {
            if (!gradesByUser[g.user_id]) gradesByUser[g.user_id] = [];
            gradesByUser[g.user_id].push(g);
        });

        const analytics = Object.entries(gradesByUser).map(([userId, grades]) => {
            const name = grades[0]?.user_name || `User ${userId}`;
            const gradesBySubject: Record<string, SubjectGrade[]> = {};
            grades.forEach(g => {
                if(!gradesBySubject[g.subject]) gradesBySubject[g.subject] = [];
                gradesBySubject[g.subject].push(g);
            });

            let totalAvgSum = 0;
            let subjectsCount = 0;
            let totalAbsences = 0;
            const subjectsData: Record<string, SubjectAnalyticsStats> = {};

            Object.entries(gradesBySubject).forEach(([subj, sGrades]) => {
                const avg = sGrades.find(g => g.avg_score !== undefined)?.avg_score ?? null;
                if (avg !== null) {
                    totalAvgSum += avg;
                    subjectsCount++;
                }
                const absences = sGrades.filter(g => g.score === 'н').length;
                totalAbsences += absences;
                subjectsData[subj] = {
                    avgScore: avg,
                    gradeCount: sGrades.filter(g => typeof g.score === 'number').length,
                    absences
                };
            });

            const overallAvg = subjectsCount > 0 ? totalAvgSum / subjectsCount : null;

            return {
                id: userId,
                name,
                overallAvgScore: overallAvg,
                totalAbsences,
                subjects: subjectsData,
                rank: 0 // will set later
            };
        });

        // Rank by average score
        analytics.sort((a, b) => (b.overallAvgScore ?? 0) - (a.overallAvgScore ?? 0));
        
        return analytics.map((s, idx) => ({ ...s, rank: idx + 1 }));
    }, [allGrades]);

    return (
        <div className="space-y-3">
            {studentsAnalytics.map(student => (
                <StudentAnalyticsCard key={student.id} student={student} />
            ))}
        </div>
    );
};


// --- Main Dashboard Component ---

interface DashboardProps {
  allGrades: SubjectGrade[];
  isLoading: boolean;
}

const Dashboard: React.FC<DashboardProps> = ({ allGrades, isLoading }) => {
    const [viewMode, setViewMode] = useState<'students' | 'subjects'>('subjects');

    if (isLoading) {
        return <div className="text-center p-10 text-text-secondary dark:text-dark-text-secondary animate-pulse">Загрузка данных дашборда...</div>;
    }

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Segmented Control View Switcher - Compact Version */}
            <div className="flex mb-4 p-1 bg-white/40 dark:bg-dark-secondary/50 backdrop-blur-md rounded-xl border border-white/20 dark:border-white/10">
                <button
                    onClick={() => setViewMode('subjects')}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all duration-300 ${
                        viewMode === 'subjects'
                        ? 'bg-white dark:bg-dark-primary text-accent dark:text-dark-accent shadow-sm'
                        : 'text-text-secondary dark:text-dark-text-secondary hover:bg-white/30 dark:hover:bg-white/5'
                    }`}
                >
                    По предметам
                </button>
                <button
                    onClick={() => setViewMode('students')}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all duration-300 ${
                        viewMode === 'students'
                        ? 'bg-white dark:bg-dark-primary text-accent dark:text-dark-accent shadow-sm'
                        : 'text-text-secondary dark:text-dark-text-secondary hover:bg-white/30 dark:hover:bg-white/5'
                    }`}
                >
                    По студентам
                </button>
            </div>

            {viewMode === 'subjects' ? (
                <SubjectsView allGrades={allGrades} />
            ) : (
                <StudentsView allGrades={allGrades} />
            )}
        </div>
    );
};

export default Dashboard;
