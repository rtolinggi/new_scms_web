import { DashboardClient } from '@/components/dashboard/dashboard-client';

const caseVolumeData = [
    { day: 'Mon', cases: 14, reviews: 6 },
    { day: 'Tue', cases: 18, reviews: 9 },
    { day: 'Wed', cases: 22, reviews: 11 },
    { day: 'Thu', cases: 17, reviews: 8 },
    { day: 'Fri', cases: 26, reviews: 14 },
    { day: 'Sat', cases: 24, reviews: 12 },
    { day: 'Sun', cases: 20, reviews: 10 },
];

const pipelineData = [
    { stage: 'imported', value: 80 },
    { stage: 'mapped', value: 62 },
    { stage: 'approved', value: 48 },
    { stage: 'investigating', value: 32 },
];

const statusData = [
    { name: 'open', value: 46 },
    { name: 'inReview', value: 22 },
    { name: 'approved', value: 18 },
    { name: 'closed', value: 14 },
];

const statusColors = ['#0EA5E9', '#F97316', '#22C55E', '#6366F1'];

export default function DashboardPage() {
    const translations = {
        controlCenter: 'Control Center',
        overviewSubtitle: 'Overview of system activity and performance metrics.',
        welcomeBack: 'Welcome back, {name}!',
        timeframes: {
            today: 'Today',
            '7d': 'Last 7 Days',
            '30d': 'Last 30 Days',
            '90d': 'Last 90 Days',
        },
        kpiCards: {
            activeCases: 'Active Cases',
            pendingReviews: 'Pending Reviews',
            newBiTasks: 'New BI Tasks',
            investigationReports: 'Investigation Reports',
        },
        kpiDeltas: {
            activeCases: '+12% from last month',
            pendingReviews: '+4 this week',
            newBiTasks: '13 tasks unassigned',
            investigationReports: '+10 recent submissions',
        },
        caseVolumeTitle: 'Case Volume & Reviews',
        caseVolumeDesc: 'Daily volume over the selected timeframe',
        caseVolumeLast7: 'Last 7 Days',
        caseVolumeCases: 'Cases',
        caseVolumeReviews: 'Reviews',
        biTaskTitle: 'BI Task Pipeline',
        biTaskDesc: 'Funnel tracking from import to investigation',
        biTaskTasks: 'Tasks',
        biTaskStages: {
            imported: 'Imported',
            mapped: 'Mapped',
            approved: 'Approved',
            investigating: 'Investigating',
        },
        caseStatusTitle: 'Case Status Distribution',
        caseStatusDesc: 'Status breakdown across active cases',
        caseStatus: {
            open: 'Open',
            inReview: 'In Review',
            approved: 'Approved',
            closed: 'Closed',
        },
        activityFeedTitle: 'Recent Activity Feed',
        activityFeedDesc: 'Latest systemic and case-specific activities',
        activityFeed: {
            biTaskImport: 'BI Task Data Import',
            biTaskImportDetail: 'Batch import of 46 new suspect records completed.',
            mappingApproved: 'Case Mapping Approved',
            mappingApprovedDetail: 'Case #24-1032 successfully approved for investigation.',
            investigationSubmitted: 'Investigation Report Submitted',
            investigationSubmittedDetail: 'Report for Case #24-1028 submitted by Inv-1.',
            highRiskFlag: 'High Risk Alert Triggered',
            highRiskFlagDetail: 'Case #24-1024 escalated due to severe findings.',
        },
        investigatorsActive: '12 active investigators online',
        viewSystemLogs: 'View all system logs',
    };

    return (
        <DashboardClient
            translations={translations}
            caseVolumeData={caseVolumeData}
            pipelineData={pipelineData}
            statusData={statusData}
            statusColors={statusColors}
        />
    );
}
