import React from 'react';
import { Redirect } from 'expo-router';
import { useKconStore } from '../src/store/kconStore';

export default function IndexRoute() {
  const isSignedIn = useKconStore((s) => s.auth.isSignedIn);
  return <Redirect href={isSignedIn ? '/(tabs)' : '/login'} />;
}
