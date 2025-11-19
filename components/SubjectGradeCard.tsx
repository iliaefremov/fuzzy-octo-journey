
import React, { useMemo, useState } from 'react';
import type { SubjectGrade } from '../types';
import BottomSheet from './BottomSheet';
import AnalyticsSheetContent from './AnalyticsSheetContent';
import { getGradeAnalysis } from '../services/geminiService';
import { getSubjectIcon, getAvgGradeColor, getScorePillColor, formatScore, getPluralForm } from '../utils/helpers';

interface GradeListItemProps {
  grade: SubjectGrade;
}

const GradeListItem: React.FC<GradeListItemProps> = ({ grade }) => (
    <li className="flex justify-between items-center bg-white/50 dark:bg-dark-primary/60 backdrop-blur-sm px-3 py-2 rounded-xl border border-white/20 dark:border-white/5 shadow-soft-subtle dark:shadow-dark-soft-subtle">
        <div className="min-w-0 pr-2">
            <p className="text-sm font-medium text-text-primary dark:text-dark-text-primary break-words">{grade.topic}</p>
            <p className="text-xs text-text-secondary dark:text-dark-text-secondary mt-0.5">
                {new Date(grade.date).toLocaleString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
        </div>
        {grade.score !== null && (
          <div className={`w-9 h-9 flex-shrink-0 rounded-full flex items-center justify-center text-sm font-bold ${getScorePillColor(grade.score)}`}>
              {formatScore(grade.score)}
          </div>
        )}
    </li>
);

interface SubjectGradeCardProps {
  subject: string;
  grades: SubjectGrade[];
  cachedAnalysis: { data: string; timestamp: number } | undefined;
  onAnalysisFetched: (recommendation: string) => void;
}

const SubjectGradeCard: React.FC<SubjectGradeCardProps> = ({ subject, grades, cachedAnalysis, onAnalysisFetched }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isAnalyticsOpen, setAnalyticsOpen] = useState(false);
  const [isAbsencesOpen, setAbsencesOpen] = useState(false);
  const [isFetchingAnalytics, setIsFetchingAnalytics] = useState(false);
  
  const CACHE_DURATION = 12 * 60 * 60 * 1000; // 12 hours

  const { absences, avgScore } = useMemo(() => {
    const subjectAbsences = grades.filter(g => g.score === 'н');
    const avgScoreFromSheet = grades.find(g => g.avg_score !== undefined)?.avg_score;
    const finalAvgScore: number | null = avgScoreFromSheet !== undefined ? avgScoreFromSheet : null;
    
    return {
        absences: subjectAbsences,
        avgScore: finalAvgScore,
    };
  }, [grades]);
  
  const handleOpenAnalytics = async () => {
    setAnalyticsOpen(true);
    const isCacheValid = cachedAnalysis && (Date.now() - cachedAnalysis.timestamp < CACHE_DURATION);
    
    // Fetch only if cache is invalid and not currently fetching.
    if (!isCacheValid && !isFetchingAnalytics) {
        setIsFetchingAnalytics(true);
        try {
            const rec = await getGradeAnalysis(subject, grades);
            onAnalysisFetched(rec);
        } catch (e) {
            console.error(e);
            onAnalysisFetched("Не удалось загрузить рекомендации из-за ошибки.");
        } finally {
            setIsFetchingAnalytics(false);
        }
    }
  };


  const displayedGrades = isExpanded ? grades : grades.slice(0, 1);
  const hasAbsences = absences.length > 0;
  const iconClass = getSubjectIcon(subject);

  return (
    <>
    <div className="bg-white/40 dark:bg-dark-secondary/50 backdrop-blur-3xl border border-white/30 dark:border-white/10 shadow-soft-lg dark:shadow-dark-soft-lg rounded-3xl transition-all duration-300 ease-in-out p-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-accent/10 dark:bg-accent/20 flex items-center justify-center text-accent dark:text-dark-accent">
                 <i className={`ph-duotone ${iconClass} text-2xl`}></i>
            </div>
            <h3 className="font-bold text-text-primary dark:text-dark-text-primary break-words flex-1">{subject}</h3>
        </div>
        {avgScore !== null && (
          <div className={`text-2xl font-bold whitespace-nowrap pl-2 ${getAvgGradeColor(avgScore)}`}>
            {avgScore.toFixed(2)}
          </div>
        )}
      </div>

      <div className="flex gap-2 mt-3">
        <button
          onClick={() => setAbsencesOpen(true)}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-bold transition-colors ${
              hasAbsences
              ? 'bg-red-50 dark:bg-red-900/10 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/20'
              : 'bg-green-50 dark:bg-green-900/10 text-green-600 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/20'
          }`}
          aria-label={hasAbsences ? `Показать отработки по предмету ${subject}, количество: ${absences.length}` : `Нет отработок по предмету ${subject}`}
        >
           {hasAbsences ? (
              <>
                 <i className="ph-bold ph-warning-circle text-sm"></i>
                 <span>{absences.length} {getPluralForm(absences.length, 'отработка', 'отработки', 'отработок')}</span>
              </>
           ) : (
              <>
                 <i className="ph-bold ph-sparkle text-sm"></i>
                 <span>Нет отработок</span>
              </>
           )}
        </button>
        <button
          onClick={handleOpenAnalytics}
          className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-bold bg-accent/10 dark:bg-accent/20 text-accent dark:text-dark-accent hover:bg-accent/20 dark:hover:bg-accent/30 transition-colors"
          aria-label={`Показать аналитику по предмету ${subject}`}
        >
          <i className="ph-bold ph-chart-bar text-accent dark:text-dark-accent"></i>
          <span>Аналитика</span>
        </button>
      </div>
      
        {grades.length > 0 && (
            <div
                className={`relative mt-4 ${grades.length > 1 ? 'cursor-pointer group' : ''} mb-2`}
                onClick={grades.length > 1 ? () => setIsExpanded(!isExpanded) : undefined}
                aria-expanded={isExpanded}
                role={grades.length > 1 ? 'button' : undefined}
                tabIndex={grades.length > 1 ? 0 : -1}
                onKeyDown={grades.length > 1 ? (e) => (e.key === 'Enter' || e.key === ' ') && setIsExpanded(!isExpanded) : undefined}
                aria-label={isExpanded ? "Скрыть оценки" : `Показать все ${grades.length} оценки`}
            >
                {/* Элементы для эффекта стопки */}
                {!isExpanded && grades.length > 2 && (
                    <div className="absolute top-0 left-0 w-full h-full bg-white/40 dark:bg-dark-secondary/50 backdrop-blur-3xl border border-white/30 dark:border-white/10 rounded-3xl transform translate-y-2 opacity-75 transition-transform duration-300 group-hover:translate-y-3"></div>
                )}
                {!isExpanded && grades.length > 1 && (
                    <div className="absolute top-0 left-0 w-full h-full bg-white/40 dark:bg-dark-secondary/50 backdrop-blur-3xl border border-white/30 dark:border-white/10 rounded-3xl transform translate-y-1 opacity-90 transition-transform duration-300 group-hover:translate-y-1.5"></div>
                )}

                <ul className="space-y-2 relative">
                    {displayedGrades.map((grade, index) => (
                        <GradeListItem key={`${grade.date}-${grade.topic}-${index}`} grade={grade} />
                    ))}
                </ul>
            </div>
        )}

    </div>

    <BottomSheet isOpen={isAnalyticsOpen} onClose={() => setAnalyticsOpen(false)} title={`Аналитика по предмету ${subject.toLowerCase()}`}>
        <AnalyticsSheetContent 
            subject={subject} 
            grades={grades} 
            isGenerating={isFetchingAnalytics || !cachedAnalysis}
            recommendation={cachedAnalysis?.data}
        />
    </BottomSheet>

    <BottomSheet isOpen={isAbsencesOpen} onClose={() => setAbsencesOpen(false)} title={`Отработки по предмету ${subject.toLowerCase()}`}>
        {absences.length > 0 ? (
            <ul className="space-y-2">
                {[...absences].reverse().map((absence, index) => (
                    <li key={index} className="flex justify-between items-center bg-secondary dark:bg-dark-secondary px-3 py-2 rounded-xl border border-border-color dark:border-dark-border-color">
                        <div className="min-w-0 pr-2">
                            <p className="text-sm font-medium text-text-primary dark:text-dark-text-primary break-words">{absence.topic}</p>
                            <p className="text-xs text-text-secondary dark:text-dark-text-secondary mt-0.5">
                                {new Date(absence.date).toLocaleString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}
                            </p>
                        </div>
                    </li>
                ))}
            </ul>
        ) : (
             <p className="text-center text-text-secondary dark:text-dark-text-secondary py-8">Пропусков по этому предмету нет.</p>
        )}
    </BottomSheet>
    </>
  );
};

export default SubjectGradeCard;
