import React from 'react';
import { useRouter } from 'expo-router';
import { StudentDashboardTemplate } from '../../src/components/templates';

export default function StudentDashboardScreen() {
  const router = useRouter();
  return <StudentDashboardTemplate onOpenLogin={() => router.replace('/login')} />;
}
