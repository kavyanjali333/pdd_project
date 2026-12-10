import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import { AuthProvider, useAuth } from './src/context/AuthContext';
import { COLORS } from './src/theme/colors';
import { LoadingView } from './src/components/StateViews';

import HomeScreen from './src/screens/HomeScreen';
import CountriesScreen from './src/screens/CountriesScreen';
import VisaDetailsScreen from './src/screens/VisaDetailsScreen';
import CompareScreen from './src/screens/CompareScreen';
import EligibilityScreen from './src/screens/EligibilityScreen';
import ChatbotScreen from './src/screens/ChatbotScreen';
import MoreInfoScreen from './src/screens/MoreInfoScreen';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import ApplyScreen from './src/screens/ApplyScreen';
import ApplicationDetailScreen from './src/screens/ApplicationDetailScreen';
import DocumentsScreen from './src/screens/DocumentsScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import AdminScreen from './src/screens/AdminScreen';

const Tab = createBottomTabNavigator();
const HomeStack = createNativeStackNavigator();
const CountriesStack = createNativeStackNavigator();
const AccountStack = createNativeStackNavigator();

const HEADER_OPTS = {
  headerStyle: { backgroundColor: COLORS.navy900 },
  headerTintColor: COLORS.white,
  headerTitleStyle: { fontWeight: '800', fontSize: 16 },
};

function HomeStackScreen() {
  return (
    <HomeStack.Navigator screenOptions={HEADER_OPTS}>
      <HomeStack.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: 'Hassle-Free Visa' }}
      />
      <HomeStack.Screen
        name="VisaDetails"
        component={VisaDetailsScreen}
        options={({ route }) => ({ title: route.params?.name || 'Visa Guide' })}
      />
      <HomeStack.Screen name="Compare" component={CompareScreen} options={{ title: 'Compare Visas' }} />
      <HomeStack.Screen
        name="Eligibility"
        component={EligibilityScreen}
        options={{ title: 'Eligibility AI' }}
      />
      <HomeStack.Screen
        name="MoreInfo"
        component={MoreInfoScreen}
        options={{ title: 'About, FAQs & Support' }}
      />
      <HomeStack.Screen name="Apply" component={ApplyScreen} options={{ title: 'Visa Application' }} />
      <HomeStack.Screen
        name="ApplicationDetail"
        component={ApplicationDetailScreen}
        options={{ title: 'Application Tracking' }}
      />
      <HomeStack.Screen name="Login" component={LoginScreen} options={{ title: 'Sign In' }} />
      <HomeStack.Screen name="Register" component={RegisterScreen} options={{ title: 'Register' }} />
    </HomeStack.Navigator>
  );
}

function CountriesStackScreen() {
  return (
    <CountriesStack.Navigator screenOptions={HEADER_OPTS}>
      <CountriesStack.Screen
        name="Countries"
        component={CountriesScreen}
        options={{ title: 'Destinations (15+)' }}
      />
      <CountriesStack.Screen
        name="VisaDetails"
        component={VisaDetailsScreen}
        options={({ route }) => ({ title: route.params?.name || 'Visa Guide' })}
      />
      <CountriesStack.Screen
        name="Compare"
        component={CompareScreen}
        options={{ title: 'Compare Countries' }}
      />
      <CountriesStack.Screen
        name="Eligibility"
        component={EligibilityScreen}
        options={{ title: 'Eligibility AI' }}
      />
      <CountriesStack.Screen name="Apply" component={ApplyScreen} options={{ title: 'Apply Now' }} />
      <CountriesStack.Screen
        name="ApplicationDetail"
        component={ApplicationDetailScreen}
        options={{ title: 'Application Tracking' }}
      />
      <CountriesStack.Screen name="Login" component={LoginScreen} options={{ title: 'Sign In' }} />
      <CountriesStack.Screen name="Register" component={RegisterScreen} options={{ title: 'Register' }} />
    </CountriesStack.Navigator>
  );
}

function AccountStackScreen() {
  const { isAuthenticated, isAdmin } = useAuth();

  return (
    <AccountStack.Navigator screenOptions={HEADER_OPTS}>
      {isAuthenticated ? (
        <>
          <AccountStack.Screen
            name="Dashboard"
            component={DashboardScreen}
            options={{ title: 'My Dashboard' }}
          />
          <AccountStack.Screen
            name="Apply"
            component={ApplyScreen}
            options={{ title: 'New Visa Application' }}
          />
          <AccountStack.Screen
            name="ApplicationDetail"
            component={ApplicationDetailScreen}
            options={{ title: 'Application Tracking' }}
          />
          <AccountStack.Screen
            name="Documents"
            component={DocumentsScreen}
            options={{ title: 'AI Document Check' }}
          />
          <AccountStack.Screen
            name="Profile"
            component={ProfileScreen}
            options={{ title: 'Profile & Payments' }}
          />
          {isAdmin && (
            <AccountStack.Screen
              name="Admin"
              component={AdminScreen}
              options={{ title: 'Admin Console' }}
            />
          )}
        </>
      ) : (
        <>
          <AccountStack.Screen name="Login" component={LoginScreen} options={{ title: 'Sign In' }} />
          <AccountStack.Screen
            name="Register"
            component={RegisterScreen}
            options={{ title: 'Create Account' }}
          />
        </>
      )}
    </AccountStack.Navigator>
  );
}

function MainNavigator() {
  const { loading, isAuthenticated } = useAuth();

  if (loading) {
    return <LoadingView label="Starting Hassle-Free Visa..." />;
  }

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.sky600,
        tabBarInactiveTintColor: COLORS.slate500,
        tabBarStyle: {
          backgroundColor: COLORS.white,
          borderTopColor: COLORS.slate200,
          height: 60,
          paddingBottom: 6,
          paddingTop: 6,
        },
        tabBarIcon: ({ color, size }) => {
          let iconName = 'home-outline';
          if (route.name === 'HomeTab') iconName = 'home-outline';
          else if (route.name === 'CountriesTab') iconName = 'globe-outline';
          else if (route.name === 'ChatbotTab') iconName = 'chatbubble-ellipses-outline';
          else if (route.name === 'AccountTab') {
            iconName = isAuthenticated ? 'grid-outline' : 'person-outline';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="HomeTab" component={HomeStackScreen} options={{ title: 'Home' }} />
      <Tab.Screen
        name="CountriesTab"
        component={CountriesStackScreen}
        options={{ title: 'Countries' }}
      />
      <Tab.Screen
        name="ChatbotTab"
        component={ChatbotScreen}
        options={{
          title: 'AI Guide',
          headerShown: true,
          ...HEADER_OPTS,
          headerTitle: 'AI Visa Assistant',
        }}
      />
      <Tab.Screen
        name="AccountTab"
        component={AccountStackScreen}
        options={{ title: isAuthenticated ? 'Dashboard' : 'Account' }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <NavigationContainer>
        <StatusBar style="light" />
        <MainNavigator />
      </NavigationContainer>
    </AuthProvider>
  );
}
