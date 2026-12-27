import { Andika_400Regular } from '@expo-google-fonts/andika/400Regular';
import { Andika_700Bold } from '@expo-google-fonts/andika/700Bold';
import { setAudioModeAsync } from 'expo-audio';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { deleteLeftoverVoice } from './src/audio/childVoice';
import type { Progress } from './src/lesson/engine.ts';
import { Home } from './src/screens/Home.tsx';
import { MicSetup, Parent } from './src/screens/Parent.tsx';
import { Session } from './src/screens/Session.tsx';
import { StoryScreen } from './src/story/StoryScreen.tsx';
import { loadProgress, saveProgress } from './src/storage.ts';
import { color } from './src/ui.tsx';

export default function App() {
  const [fontsLoaded, fontError] = useFonts({ Andika_400Regular, Andika_700Bold });
  const [progress, setProgress] = useState<Progress | null>(null);
  const [screen, setScreen] = useState<'home' | 'story' | 'mic' | 'session' | 'parent'>('home');

  useEffect(() => {
    deleteLeftoverVoice();
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    loadProgress().then(setProgress);
  }, []);

  function change(p: Progress) {
    setProgress(p);
    saveProgress(p);
  }

  const home = () => setScreen('home');
  const ready = progress && (fontsLoaded || fontError);
  if (ready && (screen === 'home' || screen === 'story')) {
    return (
      <SafeAreaProvider>
        <StatusBar style="dark" />
        {screen === 'home' ? (
          <Home
            onStart={() => setScreen(progress.micAsked ? 'story' : 'mic')}
            onParent={() => setScreen('parent')}
          />
        ) : (
          <StoryScreen progress={progress} onChange={change} onExit={home} />
        )}
      </SafeAreaProvider>
    );
  }
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.page}>
        <StatusBar style="dark" />
        <View style={styles.column}>
          {ready && screen === 'mic' && (
            <MicSetup
              progress={progress}
              onChange={change}
              onExit={home}
              onReady={() => setScreen('story')}
            />
          )}
          {ready && screen === 'session' && (
            <Session progress={progress} onChange={change} onExit={home} />
          )}
          {ready && screen === 'parent' && (
            <Parent
              progress={progress}
              onChange={change}
              onExit={home}
              onLetters={() => setScreen('session')}
            />
          )}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.page },
  column: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center', padding: 20 },
});
