import React from 'react';
import { useRouter } from 'expo-router';
import { AppLoginTemplate } from '../src/components/templates';
import { useKconStore } from '../src/store/kconStore';

export default function LoginScreen() {
  const router = useRouter();
  const loginWithUeh = useKconStore((s) => s.loginWithUeh);

  const handleContinue = async () => {
    await loginWithUeh();
    router.replace('/(tabs)');
  };

  return <AppLoginTemplate onContinueWithUeh={() => void handleContinue()} />;
}
