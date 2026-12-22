import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth, isFirebaseConfigured } from './firebase/config';
import {
  createProject,
  createSchedule,
  createWorkLog,
  deleteProject,
  deleteSchedule,
  deleteWorkLog,
  subscribeProjects,
  subscribeSchedules,
  subscribeWorkLogs,
  updateProject,
  updateSchedule,
  updateWorkLog,
} from './firebase/services';
import { AppUser, Project, ScheduleItem, TabId, WorkLog } from './types';
import { getTodayKey } from './utils/date';
import { AuthScreen } from './components/AuthScreen';
import { TopNav } from './components/TopNav';
import { SplitViewWorkspace } from './components/SplitViewWorkspace';
import { ProjectMasterModal } from './components/ProjectMasterModal';
import { MonthlyView } from './components/MonthlyView';
import { WeeklyView } from './components/WeeklyView';
import { DailyView } from './components/DailyView';

export const App: React.FC = () => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(!isFirebaseConfigured);

  // Data collections
  const [projects, setProjects] = useState<Project[]>([]);
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [workLogs, setWorkLogs] = useState<WorkLog[]>([]);

  // Navigation & Split View state
  const [leftTab, setLeftTab] = useState<TabId>('monthly');
  const [rightTab, setRightTab] = useState<TabId | null>(null);
  const [draggingTab, setDraggingTab] = useState<TabId | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(getTodayKey());
  const [projectModalOpen, setProjectModalOpen] = useState(false);

  // Firebase Auth listener
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthReady(true);
      return;
    }

    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        setUser({
          uid: fbUser.uid,
          email: fbUser.email,
          displayName: fbUser.displayName,
          photoURL: fbUser.photoURL,
          isDemo: false,
        });
      } else {
        setUser((prev) => (prev?.isDemo ? prev : null));
      }
      setAuthReady(true);
    });

    return () => unsub();
  }, []);

  // Firestore / Demo real-time subscriptions
  useEffect(() => {
    if (!user) {
      setProjects([]);
      setSchedules([]);
      setWorkLogs([]);
      return;
    }

    const isDemo = Boolean(user.isDemo);
    const unsubProjects = subscribeProjects(user.uid, isDemo, setProjects);
    const unsubSchedules = subscribeSchedules(user.uid, isDemo, setSchedules);
    const unsubWorkLogs = subscribeWorkLogs(user.uid, isDemo, setWorkLogs);

    return () => {
      unsubProjects();
      unsubSchedules();
      unsubWorkLogs();
    };
  }, [user]);

  const handleEnterDemo = () => {
    setUser({
      uid: 'demo-user',
      email: 'demo@worklog.local',
      displayName: '데모 사용자',
      photoURL: null,
      isDemo: true,
    });
  };

  const handleSignOut = async () => {
    if (user?.isDemo) {
      setUser(null);
      return;
    }
    if (auth) {
      await signOut(auth);
    }
    setUser(null);
  };

  const handleSelectTab = (tab: TabId) => {
    if (rightTab === null) {
      setLeftTab(tab);
      return;
    }
    // In split mode: if user clicks a tab that isn't on the right, put it on the left
    if (rightTab !== tab) {
      setLeftTab(tab);
    }
  };

  const handleOpenInSplit = (tab: TabId) => {
    // If clicking split on the same tab as leftTab while not split, open daily or monthly on right
    if (rightTab === null && tab === leftTab) {
      setRightTab(tab === 'daily' ? 'monthly' : 'daily');
      return;
    }
    setRightTab(tab);
  };

  const handleSelectDateForDaily = (dateKey: string) => {
    setSelectedDate(dateKey);
    if (rightTab !== null) {
      setRightTab('daily');
    } else {
      setLeftTab('daily');
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cb-canvas">
        <div className="flex items-center gap-2.5 text-sm font-medium text-cb-body">
          <span className="h-2.5 w-2.5 rounded-full bg-cb-primary animate-pulse" />
          WorkLog 불러오는 중...
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen onEnterDemo={handleEnterDemo} />;
  }

  const isDemo = Boolean(user.isDemo);

  const renderView = (tab: TabId) => {
    switch (tab) {
      case 'monthly':
        return (
          <MonthlyView
            selectedDate={selectedDate}
            projects={projects}
            schedules={schedules}
            workLogs={workLogs}
            onSelectDateForDaily={handleSelectDateForDaily}
            onCreateSchedule={async (dateKey, title) => {
              await createSchedule(user.uid, isDemo, dateKey, title);
            }}
            onUpdateSchedule={(id, title) => updateSchedule(isDemo, id, title)}
            onDeleteSchedule={(id) => deleteSchedule(isDemo, id)}
          />
        );
      case 'weekly':
        return (
          <WeeklyView
            selectedDate={selectedDate}
            projects={projects}
            schedules={schedules}
            workLogs={workLogs}
            onSelectDateForDaily={handleSelectDateForDaily}
          />
        );
      case 'daily':
        return (
          <DailyView
            selectedDate={selectedDate}
            projects={projects}
            schedules={schedules}
            workLogs={workLogs}
            onChangeDate={setSelectedDate}
            onCreateProject={(payload) => createProject(user.uid, isDemo, payload)}
            onCreateSchedule={async (dateKey, title) => {
              await createSchedule(user.uid, isDemo, dateKey, title);
            }}
            onDeleteSchedule={(id) => deleteSchedule(isDemo, id)}
            onCreateWorkLog={async (payload) => {
              await createWorkLog(user.uid, isDemo, payload);
            }}
            onUpdateWorkLog={(id, payload) => updateWorkLog(isDemo, id, payload)}
            onDeleteWorkLog={(id) => deleteWorkLog(isDemo, id)}
          />
        );
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-cb-canvas">
      <TopNav
        leftTab={leftTab}
        rightTab={rightTab}
        isSplit={rightTab !== null}
        user={user}
        projectCount={projects.length}
        onSelectTab={handleSelectTab}
        onOpenInSplit={handleOpenInSplit}
        onOpenProjectMaster={() => setProjectModalOpen(true)}
        onSignOut={handleSignOut}
        onTabDragStart={(tab) => setDraggingTab(tab)}
        onTabDragEnd={() => setDraggingTab(null)}
      />

      <SplitViewWorkspace
        leftTab={leftTab}
        rightTab={rightTab}
        draggingTab={draggingTab}
        onChangeLeftTab={setLeftTab}
        onChangeRightTab={setRightTab}
        onDropRightSplit={(tab) => {
          setRightTab(tab);
          setDraggingTab(null);
        }}
        onCloseSplit={() => setRightTab(null)}
        renderView={(tab) => renderView(tab)}
      />

      <ProjectMasterModal
        isOpen={projectModalOpen}
        projects={projects}
        onClose={() => setProjectModalOpen(false)}
        onCreateProject={async (payload) => {
          await createProject(user.uid, isDemo, payload);
        }}
        onUpdateProject={(id, payload) => updateProject(isDemo, id, payload)}
        onDeleteProject={(id) => deleteProject(isDemo, id)}
      />
    </div>
  );
};

export default App;
