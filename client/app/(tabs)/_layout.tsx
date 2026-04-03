import { Tabs } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/store/useAuthStore';
import { useSocket } from '../../src/hooks/useSocket';
import { connectSocket } from '../../src/socket/socketClient';

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

function TabIcon({ name, focused }: { name: IoniconsName; focused: boolean }) {
  return (
    <Ionicons
      name={name}
      size={23}
      color={focused ? '#0A84FF' : 'rgba(245,245,247,0.32)'}
    />
  );
}

export default function TabsLayout() {
  const token = useAuthStore((s) => s.token);
  useSocket();

  useEffect(() => {
    if (token) connectSocket(token).catch(console.error);
  }, [token]);

  return (
    <Tabs
      screenOptions={{
        tabBarStyle: {
          backgroundColor: 'transparent',
          borderTopWidth: 0,
          position: 'absolute',
          elevation: 0,
          height: 82,
        },
        tabBarBackground: () => (
          <BlurView
            tint="systemChromeMaterialDark"
            intensity={100}
            style={[StyleSheet.absoluteFill, styles.tabBorder]}
          />
        ),
        tabBarActiveTintColor: '#0A84FF',
        tabBarInactiveTintColor: 'rgba(245,245,247,0.32)',
        tabBarLabelStyle: {
          fontFamily: 'Inter_500Medium',
          fontSize: 10,
          marginBottom: 8,
        },
        tabBarItemStyle: { paddingTop: 10 },
        headerShown: true,
        title: '',
        headerStyle: { backgroundColor: 'transparent' },
        headerShadowVisible: false,
        headerBackground: () => (
          <BlurView tint="systemChromeMaterialDark" intensity={100} style={StyleSheet.absoluteFill} />
        ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Messages',
          tabBarLabel: 'Messages',
          tabBarIcon: ({ focused }) => (
            <TabIcon name={focused ? 'chatbubbles' : 'chatbubbles-outline'} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="groups"
        options={{
          title: 'Groupes',
          tabBarLabel: 'Groupes',
          tabBarIcon: ({ focused }) => (
            <TabIcon name={focused ? 'people' : 'people-outline'} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="contacts"
        options={{
          title: 'Contacts',
          tabBarLabel: 'Contacts',
          tabBarIcon: ({ focused }) => (
            <TabIcon name={focused ? 'person-add' : 'person-add-outline'} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Réglages',
          tabBarLabel: 'Réglages',
          tabBarIcon: ({ focused }) => (
            <TabIcon name={focused ? 'settings' : 'settings-outline'} focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBorder: {
    borderTopWidth: 0.5,
    borderTopColor: 'rgba(255,255,255,0.10)',
  },
});
