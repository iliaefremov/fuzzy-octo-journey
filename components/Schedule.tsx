
import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { SCHEDULE_WEEK_1, SCHEDULE_WEEK_2, NURSING_COURSE_USER_IDS } from '../constants';
import type { ScheduleItem, DaySchedule, Homework, TelegramUser } from './../types';
import { RefreshIcon } from './icons/Icons';
import { getSubjectIcon } from '../utils/helpers';

// --- Вспомогательные функции ---

const DAYS_OF_WEEK = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница'];

const getCurrentAcademicWeek = (currentDate: Date): 1 | 2 => {
    const referenceMonday = new Date('2025-09-01T00:00:00');
    const referenceWeekIndex = 0; 

    const today = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate());

    const dayOfWeek = today.getDay(); 
    const diffToMonday = 1 - (dayOfWeek === 0 ? 7 : dayOfWeek);
    const currentMonday = new Date(today);
    currentMonday.setDate(today.getDate() + diffToMonday);

    const MS_PER_DAY = 1000 * 60 * 60 * 24;
    const daysDifference = Math.round((currentMonday.getTime() - referenceMonday.getTime()) / MS_PER_DAY);
    const weeksDifference = Math.floor(daysDifference / 7);

    const currentWeekIndex = referenceWeekIndex + weeksDifference;
    
    const weekTypeIndex = ((currentWeekIndex % 2) + 2) % 2;
    return weekTypeIndex === 0 ? 1 : 2;
};

const getInitialDisplayedWeek = (currentDate: Date): 1 | 2 => {
    return getCurrentAcademicWeek(currentDate);
};

const isCurrentTimeInRange = (timeString: string): boolean => {
    try {
        const now = new Date();
        if (!timeString || !timeString.includes(' - ')) return false;
        const [startTimeStr, endTimeStr] = timeString.split(' - ');
        if (!startTimeStr || !endTimeStr) return false;
        const [startHour, startMinute] = startTimeStr.split(':').map(Number);
        const [endHour, endMinute] = endTimeStr.split(':').map(Number);
        if (isNaN(startHour) || isNaN(startMinute) || isNaN(endHour) || isNaN(endMinute)) return false;
        const classStartTime = new Date(now);
        classStartTime.setHours(startHour, startMinute, 0, 0);
        const classEndTime = new Date(now);
        classEndTime.setHours(endHour, endMinute, 0, 0);
        return now >= classStartTime && now < classEndTime;
    } catch (e) {
        console.error("Ошибка при парсинге строки времени:", timeString, e);
        return false;
    }
};

const getMonday = (date: Date): Date => {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const day = d.getDay(); 
    const diff = 1 - (day === 0 ? 7 : day); 
    d.setDate(d.getDate() + diff);
    return d;
};

const getFormattedClassType = (type: string): 'Лекция' | 'Практика' | null => {
    const typeLower = type.toLowerCase();
    if (typeLower.includes('лекция')) return 'Лекция';
    if (typeLower.includes('практика')) return 'Практика';
    return null;
};

const formatClassroom = (classroom: string): string => {
    if (!classroom) return '';
    return classroom.replace(/ауд\./g, 'аудитория').replace(/каб\./g, 'кабинет').replace(/#/g, '№');
};

const getClassTypeBadgeColor = (classType: 'Лекция' | 'Практика' | null): string => {
  const baseStyle = 'shadow-sm border transition-all duration-300';
  // White background with colored glow/shadow style
  switch (classType) {
    case 'Лекция': 
        return `${baseStyle} bg-white dark:bg-dark-secondary text-purple-600 dark:text-purple-400 border-purple-100 dark:border-purple-900/30 shadow-[0_0_12px_rgba(147,51,234,0.25)] dark:shadow-[0_0_12px_rgba(168,85,247,0.15)]`;
    case 'Практика': 
        return `${baseStyle} bg-white dark:bg-dark-secondary text-orange-600 dark:text-orange-400 border-orange-100 dark:border-orange-900/30 shadow-[0_0_12px_rgba(234,88,12,0.25)] dark:shadow-[0_0_12px_rgba(251,146,60,0.15)]`;
    default: 
        return `${baseStyle} bg-white dark:bg-dark-secondary text-text-secondary dark:text-dark-text-secondary border-border-color dark:border-white/10`;
  }
};

const parseSimpleMarkdown = (text: string | undefined) => {
    if (!text) return { __html: '' };
    
    // 1. Normalize line breaks: Convert <br> tags and \n to a standard placeholder
    let processedText = text.replace(/<br\s*\/?>/gi, '\n');
    
    const customLinkRegex = /\[([^|\]]+)\|([^\]]+)\]/g;
    const standardLinkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
    const urlRegex = /(\b(https?|ftp|file):\/\/[-A-Z0-9+&@#\/%?=~_|!:,.;]*[-A-Z0-9+&@#\/%=~_|])/ig;

    const processStandardMarkdown = (str: string) => {
        let processed = str;
        
        // Links
        processed = processed.replace(urlRegex, (url) => `<a href="${url}" target="_blank" rel="noopener noreferrer" class="text-accent dark:text-dark-accent hover:underline font-medium">${url}</a>`);
        
        // Bold (**text**)
        processed = processed.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        
        // Underline (__text__) - Using double underscore for underline as requested
        processed = processed.replace(/__(.*?)__/g, '<u>$1</u>');
        
        // Italic (*text* or _text_)
        processed = processed.replace(/\*(.*?)\*|_(.*?)_/g, '<em>$1$2</em>');
        
        // Strikethrough (~~text~~)
        processed = processed.replace(/~~(.*?)~~/g, '<del>$1</del>');

        return processed;
    };

    let resultHtml = '';
    
    // Handle Custom Links [Text|URL]
    // We need to handle this first or carefully to avoid conflict
    // A simple way is to split by links or replace them with placeholders, but let's try iterative
    
    // Replace standard markdown links first to HTML to protect them
    processedText = processedText.replace(standardLinkRegex, (match, text, url) => {
        return `<a href="${url}" target="_blank" rel="noopener noreferrer" class="text-accent dark:text-dark-accent hover:underline font-medium">${text}</a>`;
    });

    // Replace custom links [Text|URL]
    processedText = processedText.replace(customLinkRegex, (match, text, url) => {
        const safeUrl = url.trim().startsWith('http') ? url.trim() : `https://${url.trim()}`;
        return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="text-accent dark:text-dark-accent hover:underline font-medium">${text.trim()}</a>`;
    });

    // Process remaining formatting
    resultHtml = processStandardMarkdown(processedText);
    
    // Convert newlines to <br>
    resultHtml = resultHtml.replace(/\n/g, '<br />');

    return { __html: resultHtml };
};

// --- Компонент HomeworkAccordion (Redesigned) ---

interface HomeworkAccordionProps {
    task: string | undefined;
    isLoading: boolean;
}

const HomeworkAccordion: React.FC<HomeworkAccordionProps> = ({ task, isLoading }) => {
    const [isOpen, setIsOpen] = useState(false);

    // Must be defined before useMemo
    const previewText = useMemo(() => {
        if (!task) return '';
        let text = task.replace(/\[([^|\]]+)\|([^\]]+)\]/g, '$1');
        text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1');
        // Handle breaks to spaces to prevent merged words in preview
        text = text.replace(/<br\s*\/?>/gi, ' ');
        text = text.replace(/\n/g, ' ');
        text = text.replace(/<[^>]*>?/gm, '');
        text = text.replace(/\*\*/g, '').replace(/__/g, '').replace(/\*/g, '');
        return text;
    }, [task]);

    if (!isLoading && !task) return null;

    return (
        <div className="mt-3">
            <div 
                onClick={() => setIsOpen(!isOpen)}
                className={`
                    relative overflow-hidden rounded-xl transition-all duration-300 cursor-pointer border
                    bg-white/50 dark:bg-dark-primary/60 backdrop-blur-sm
                    border-white/20 dark:border-white/5 shadow-soft-subtle dark:shadow-dark-soft-subtle
                    hover:bg-white/70 dark:hover:bg-dark-primary/80
                `}
            >
                {/* Header Row - Perfectly Centered */}
                <div className="flex items-center gap-3 p-3">
                    {/* Icon */}
                    <div className="flex-shrink-0 text-lg leading-none">
                         <i className={`ph-duotone ph-notebook ${isOpen ? 'text-accent dark:text-dark-accent' : 'text-text-secondary dark:text-dark-text-secondary'}`}></i>
                    </div>

                    {/* Preview Text OR Title */}
                    <div className="flex-grow min-w-0">
                         <p className={`text-xs leading-normal line-clamp-1 ${isOpen ? 'font-bold text-accent dark:text-dark-accent' : 'font-medium text-text-primary dark:text-dark-text-primary'}`}>
                            {isLoading ? 'Загрузка задания...' : (isOpen ? 'Домашнее задание' : (previewText || 'Нет описания'))}
                        </p>
                    </div>

                    {/* Chevron */}
                    <div className="flex-shrink-0 text-text-secondary dark:text-dark-text-secondary opacity-60 leading-none">
                        <i className={`ph-bold ph-caret-down transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
                    </div>
                </div>

                {/* Expandable Body */}
                <div className={`grid transition-all duration-300 ease-in-out ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                    <div className="overflow-hidden">
                         {/* Inner padding container to avoid layout jump during animation */}
                         <div className="px-3 pb-3">
                            <div className="pt-2 border-t border-black/5 dark:border-white/5">
                                {isLoading ? (
                                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-3/4"></div>
                                ) : (
                                    <div 
                                        className="text-xs text-text-secondary dark:text-dark-text-secondary break-words leading-relaxed"
                                        dangerouslySetInnerHTML={parseSimpleMarkdown(task)}
                                    />
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};


// --- Компонент LessonItem (Compact Timeline Style) ---

interface LessonItemProps {
    item: ScheduleItem;
    isNow: boolean;
    isToday: boolean;
    isLast: boolean;
    homeworkTask: string | undefined;
    isLoadingHomework: boolean;
}

const LessonItem: React.FC<LessonItemProps> = ({ item, isNow, isToday, isLast, homeworkTask, isLoadingHomework }) => {
    const classType = getFormattedClassType(item.type);
    const [startTime, endTime] = item.time && item.time.includes(' - ') ? item.time.split(' - ') : [item.time, ''];
    
    // Glass Styles
    const cardBgClass = isToday
        ? 'bg-white/70 dark:bg-dark-secondary/60'
        : 'bg-white/40 dark:bg-dark-secondary/40';
    const cardBorderClass = 'border-white/40 dark:border-white/10';

    // Simplified glow - Removed the heavy accent shadow based on user feedback
    let glowClass = 'shadow-soft dark:shadow-dark-soft';
    if (isNow) {
        // Subtle highlight for active card
        glowClass = 'shadow-md border-accent/20 dark:border-accent/20';
    }

    const subjectIconClass = getSubjectIcon(item.subject);

    return (
        <div className="flex gap-3 group relative">
            {/* 1. Ultra-Compact Timeline Rail (Left) */}
            <div className="flex flex-col items-center w-[3.2rem] min-w-[3.2rem] pt-5"> 
                {/* Time Block */}
                <div className="flex flex-col items-end w-full pr-2 mb-1">
                    <span className={`text-[13px] font-bold font-mono tracking-tight leading-none ${isNow ? 'text-accent dark:text-dark-accent' : 'text-text-primary dark:text-dark-text-primary'} transition-colors duration-300`}>
                        {startTime}
                    </span>
                    <span className="text-[10px] font-mono text-text-secondary dark:text-dark-text-secondary opacity-60 leading-tight mt-1">
                        {endTime}
                    </span>
                </div>

                {/* The Dot */}
                <div className="relative z-10 flex items-center justify-center w-3 h-3 flex-shrink-0 my-0.5">
                    {isNow && (
                         <span className="absolute inline-flex h-full w-full rounded-full bg-red-500/80 opacity-75 animate-ping"></span>
                    )}
                    <div className={`relative w-2.5 h-2.5 rounded-full border transition-all duration-500 ${
                        isNow 
                        ? 'bg-red-500 border-red-300 dark:border-red-500/30 shadow-[0_0_8px_rgba(239,68,68,0.5)]' 
                        : 'bg-white/80 dark:bg-white/10 backdrop-blur-md border-white/40 dark:border-white/20 shadow-sm'
                    }`}>
                    </div>
                </div>

                {/* The Line (Hanging thread) */}
                {!isLast && (
                    <div className="w-px flex-grow bg-gradient-to-b from-border-color via-border-color/60 to-transparent dark:from-white/15 dark:via-white/5 dark:to-transparent mt-1 rounded-full"></div>
                )}
            </div>

            {/* 2. Content Card */}
            <div className={`flex-grow min-w-0 ${!isLast ? 'pb-6' : 'pb-2'}`}>
                <div className={`relative ${cardBgClass} backdrop-blur-2xl backdrop-saturate-150 rounded-3xl p-3.5 border ${cardBorderClass} ${glowClass} transition-all duration-300 group-hover:scale-[1.01] group-hover:shadow-lg`}>
                     <div className="flex-grow">
                        {/* Header: Icon, Subject, Badge (Fixed Right) */}
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                             <div className="flex items-center gap-3 min-w-0">
                                <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full bg-accent/10 dark:bg-accent/20 text-accent dark:text-dark-accent">
                                     <i className={`ph-duotone ${subjectIconClass} text-xl`}></i>
                                </div>
                                <p className="font-bold text-text-primary dark:text-dark-text-primary text-sm leading-tight pt-0.5 break-words line-clamp-2">
                                    {item.subject}
                                </p>
                            </div>
                            
                            {/* Right Side Badges */}
                            <div className="flex flex-col items-end gap-1 flex-shrink-0">
                                {classType && (
                                    <span className={`text-[9px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full whitespace-nowrap ${getClassTypeBadgeColor(classType)}`}>
                                        {classType}
                                    </span>
                                )}
                            </div>
                        </div>
                        
                        {/* Meta Data: Classroom, Teacher */}
                        <div className="space-y-1 text-text-secondary dark:text-dark-text-secondary text-xs pl-[2.75rem]">
                            {item.classroom && (
                                 <div className="flex items-center gap-2">
                                    <i className="ph-bold ph-map-pin text-accent dark:text-dark-accent opacity-70"></i>
                                    <span className="font-medium opacity-90">{formatClassroom(item.classroom)}</span>
                                </div>
                            )}
                            
                            {item.teacher && (
                                 <div className="flex items-center gap-2">
                                    <i className="ph-bold ph-chalkboard-teacher text-accent dark:text-dark-accent opacity-70"></i>
                                    <span className="font-medium opacity-90">{item.teacher}</span>
                                </div>
                            )}
                        </div>

                        <HomeworkAccordion task={homeworkTask} isLoading={isLoadingHomework} />
                    </div>
                </div>
            </div>
        </div>
    );
};


// --- Оптимизированный компонент DayCard (вынесен и мемоизирован) ---

interface DayCardProps {
  dayData: DaySchedule;
  weekNumber: 1 | 2;
  date: Date;
  currentAcademicWeek: 1 | 2;
  today: Date;
  homeworkMap: Map<string, string>;
  isLoadingHomework: boolean;
  user: TelegramUser | null;
}

const DayCard = React.memo<DayCardProps>(({ dayData, weekNumber, date, currentAcademicWeek, today, homeworkMap, isLoadingHomework, user }) => {
    const { day: dayName, classes } = dayData;
    const isToday = currentAcademicWeek === weekNumber && date.getDate() === today.getDate() && date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear();
    const formattedDate = date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

    const filteredClasses = useMemo(() => {
        const userId = user?.id.toString();
        return classes.filter(item => {
            const isNursing = item.subject.toLowerCase().includes('сестринское дело');
            if (isNursing && !NURSING_COURSE_USER_IDS.includes(userId ?? '')) {
                return false; 
            }
            return true;
        });
    }, [classes, user]);

    return (
        <div className="flex-shrink-0 w-full flex flex-col rounded-3xl transition-all duration-300">
            {/* Header: Day Name & Date - Reduced Left Padding */}
            <div className="flex items-center gap-2 mb-3 pl-1">
                 <div className={`w-1 h-6 rounded-full ${isToday ? 'bg-accent dark:bg-dark-accent shadow-[0_0_10px_rgba(56,121,232,0.5)]' : 'bg-text-secondary/30 dark:bg-white/20'}`}></div>
                 <div>
                    <div className="flex items-baseline gap-2">
                        <h3 className={`text-lg font-bold ${isToday ? 'text-text-primary dark:text-dark-text-primary' : 'text-text-primary dark:text-dark-text-primary'}`}>
                            {dayName}
                        </h3>
                        <p className={`text-xs font-semibold uppercase tracking-wide ${isToday ? 'text-accent dark:text-dark-accent' : 'text-text-secondary dark:text-dark-text-secondary'}`}>
                            {formattedDate}
                        </p>
                    </div>
                 </div>
            </div>

            <div className="pl-0">
                {filteredClasses.length > 0 ? filteredClasses.map((item, index) => {
                    const isNow = isToday && isCurrentTimeInRange(item.time);
                    const homeworkKey = `${weekNumber}-${dayName.trim().toLowerCase()}-${item.subject.trim().toLowerCase()}`;
                    const homeworkTask = homeworkMap.get(homeworkKey);
                    const isLast = index === filteredClasses.length - 1;
                    
                    return (
                        <LessonItem 
                            key={item.id}
                            item={item}
                            isNow={isNow}
                            isToday={isToday}
                            isLast={isLast}
                            homeworkTask={homeworkTask}
                            isLoadingHomework={isLoadingHomework}
                        />
                    );
                }) : (
                    <div className="bg-white/40 dark:bg-white/5 backdrop-blur-md rounded-3xl text-center text-text-secondary dark:text-dark-text-secondary flex flex-col items-center justify-center border border-dashed border-white/30 dark:border-white/10 p-6 min-h-[100px] mx-4 ml-[3.2rem]">
                         <i className="ph-duotone ph-coffee text-3xl mb-2 opacity-50"></i>
                        <p className="text-sm font-medium">В этот день занятий нет</p>
                    </div>
                )}
            </div>
        </div>
    );
});

// --- Основной компонент Schedule ---

interface ScheduleProps {
    user: TelegramUser | null;
    homeworks: Homework[];
    isLoadingHomework: boolean;
}

const Schedule: React.FC<ScheduleProps> = ({ user, homeworks, isLoadingHomework }) => {
    const [scheduleWeek1] = useState<DaySchedule[]>(SCHEDULE_WEEK_1);
    const [scheduleWeek2] = useState<DaySchedule[]>(SCHEDULE_WEEK_2);
    const [now, setNow] = useState(() => new Date());
    
    useEffect(() => {
        const timerId = setInterval(() => setNow(new Date()), 60 * 1000);
        return () => clearInterval(timerId);
    }, []);

    const currentAcademicWeek = useMemo(() => getCurrentAcademicWeek(now), [now]);
    const [activeWeek, setActiveWeek] = useState<1 | 2>(() => getInitialDisplayedWeek(now));
    const dayRefs = useRef<Record<string, HTMLDivElement | null>>({});

    useEffect(() => {
        setActiveWeek(getInitialDisplayedWeek(now));
    }, [currentAcademicWeek, now]);

    const homeworkMap = useMemo(() => {
        const map = new Map<string, string>();
        homeworks.forEach(hw => {
            const key = `${hw.week}-${hw.day.trim().toLowerCase()}-${hw.subject.trim().toLowerCase()}`;
            map.set(key, hw.task);
        });
        return map;
    }, [homeworks]);

    const today = useMemo(() => now, [now]);
    const scrollToDayName = useMemo(() => {
        const dayIndex = today.getDay();
        return (dayIndex > 0 && dayIndex < 6) ? DAYS_OF_WEEK[dayIndex - 1] : 'Понедельник';
    }, [today]);

    const activeWeekMonday = useMemo(() => {
        const monday = getMonday(now);
        if (activeWeek !== currentAcademicWeek) {
            if (currentAcademicWeek === 1 && activeWeek === 2) {
                monday.setDate(monday.getDate() + 7);
            }
            else if (currentAcademicWeek === 2 && activeWeek === 1) {
                monday.setDate(monday.getDate() - 7);
            }
        }
        return monday;
    }, [activeWeek, currentAcademicWeek, now]);

    const displayedSchedule = useMemo(() => {
        const scheduleData = activeWeek === 1 ? scheduleWeek1 : scheduleWeek2;
        return [...scheduleData].sort((a, b) => DAYS_OF_WEEK.indexOf(a.day) - DAYS_OF_WEEK.indexOf(b.day));
    }, [activeWeek, scheduleWeek1, scheduleWeek2]);

    useEffect(() => {
        if (activeWeek === currentAcademicWeek && scrollToDayName && !isLoadingHomework) {
            const dayElement = dayRefs.current[scrollToDayName];
            if (dayElement) {
                const animationFrameId = requestAnimationFrame(() => {
                    dayElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
                });
                return () => cancelAnimationFrame(animationFrameId);
            }
        }
    }, [activeWeek, currentAcademicWeek, scrollToDayName, isLoadingHomework]);

    return (
        <div className="animate-fade-in">
             {/* Compact Session/Vacation Pill */}
            <div className="flex justify-center mb-4">
                <div className="flex items-center gap-3 bg-white/60 dark:bg-dark-secondary/60 backdrop-blur-md border border-white/20 dark:border-white/10 px-4 py-1.5 rounded-full shadow-sm">
                    <div className="flex items-center gap-1.5">
                        <i className="ph-fill ph-lightning text-red-500 text-xs"></i>
                        <span className="text-[10px] font-bold text-text-secondary dark:text-dark-text-secondary uppercase tracking-wide">Сессия: 12–25 янв</span>
                    </div>
                    <div className="w-px h-3 bg-border-color dark:bg-white/10"></div>
                    <div className="flex items-center gap-1.5">
                        <i className="ph-fill ph-smiley text-green-500 text-xs"></i>
                        <span className="text-[10px] font-bold text-text-secondary dark:text-dark-text-secondary uppercase tracking-wide">Каникулы: 26 янв – 1 фев</span>
                    </div>
                </div>
            </div>

            {/* Improved Segmented Control for Week Selection - Compact Version */}
            <div className="flex mb-4 p-1 bg-slate-100 dark:bg-slate-800/60 rounded-xl border border-slate-200/60 dark:border-white/5">
                <button 
                    onClick={() => setActiveWeek(1)} 
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all duration-300 ${
                        activeWeek === 1 
                        ? 'bg-white dark:bg-slate-700 text-accent dark:text-dark-accent shadow-[0_2px_8px_rgba(0,0,0,0.08)] dark:shadow-none' 
                        : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
                    }`}
                >
                    1 неделя
                </button>
                <button 
                    onClick={() => setActiveWeek(2)} 
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all duration-300 ${
                        activeWeek === 2 
                        ? 'bg-white dark:bg-slate-700 text-accent dark:text-dark-accent shadow-[0_2px_8px_rgba(0,0,0,0.08)] dark:shadow-none' 
                        : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
                    }`}
                >
                    2 неделя
                </button>
            </div>

            <div className="space-y-8">
                {displayedSchedule.map((dayData, index) => {
                    const dayDate = new Date(activeWeekMonday);
                    dayDate.setDate(dayDate.getDate() + index);
                    const isScrollTarget = activeWeek === currentAcademicWeek && dayData.day === scrollToDayName;
                    return (
                        <div key={`w${activeWeek}-${dayData.day}`} ref={el => { dayRefs.current[dayData.day] = el; }} className={isScrollTarget ? 'scroll-target' : ''}>
                            <DayCard
                                dayData={dayData}
                                weekNumber={activeWeek}
                                date={dayDate}
                                currentAcademicWeek={currentAcademicWeek}
                                today={today}
                                homeworkMap={homeworkMap}
                                isLoadingHomework={isLoadingHomework}
                                user={user}
                            />
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default Schedule;
