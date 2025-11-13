import 'react-native-gesture-handler';
import React, { useMemo, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  SafeAreaView,
  View,
  Text,
  FlatList,
  StyleSheet,
  Image,
  TouchableOpacity,
  Alert,
  TextInput,
  Linking,
} from 'react-native';
import { Swipeable, RectButton } from 'react-native-gesture-handler';

import contacts from './contact_sample_data.json';

export default function App() {
  const [searchQuery, setSearchQuery] = useState('');
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  // Alert with details + actions
  const handlePressContact = (item) => {
    Alert.alert(
      item.name,
      `📞 Phone: ${item.phone}\n✉️ Email: ${item.email}\n📍 Address: ${item.address}`,
      [
        {
          text: 'Call',
          onPress: () => handleCall(item.phone),
        },
        {
          text: 'Email',
          onPress: () => handleEmail(item.email),
        },
        {
          text: 'Close',
          style: 'cancel',
        },
      ]
    );
  };

  const handleToggleFavorite = (id) => {
    setFavoriteIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 700);
  };

  const handleCall = (phone) => {
    const cleaned = phone.replace(/[^0-9+]/g, '');
    Linking.openURL(`tel:${cleaned}`);
  };

  const handleEmail = (email) => {
    Linking.openURL(`mailto:${email}`);
  };

  const handleMessage = (phone) => {
    const cleaned = phone.replace(/[^0-9+]/g, '');
    Linking.openURL(`sms:${cleaned}`);
  };

  const filteredContacts = useMemo(() => {
    const text = searchQuery.toLowerCase().trim();
    if (!text) return contacts;
    return contacts.filter((c) => c.name.toLowerCase().includes(text));
  }, [searchQuery]);

  const renderItem = ({ item }) => {
    const isFavorite = favoriteIds.includes(item.id);

    return (
      <Swipeable
        renderLeftActions={() => (
          <View style={styles.swipeActionWrapper}>
            <RectButton
              style={[styles.swipeAction, styles.callAction]}
              onPress={() => handleCall(item.phone)}
            >
              <Text style={styles.swipeActionText}>Call</Text>
            </RectButton>
          </View>
        )}
        renderRightActions={() => (
          <View style={styles.swipeActionWrapper}>
            <RectButton
              style={[styles.swipeAction, styles.messageAction]}
              onPress={() => handleMessage(item.phone)}
            >
              <Text style={styles.swipeActionText}>Message</Text>
            </RectButton>
          </View>
        )}
      >
        <TouchableOpacity
          activeOpacity={0.9}
          style={[styles.card, isFavorite && styles.favoriteCard]}
          onPress={() => handlePressContact(item)}
          onLongPress={() => handleToggleFavorite(item.id)}
        >
          <Image source={{ uri: item.avatar }} style={styles.avatar} />

          <View style={styles.infoContainer}>
            <View style={styles.nameRow}>
              <Text style={styles.name}>{item.name}</Text>
              {isFavorite && <Text style={styles.star}>⭐</Text>}
            </View>

            <Text style={styles.phone}>📞 {item.phone}</Text>
            <Text style={styles.email}>✉️ {item.email}</Text>
          </View>
        </TouchableOpacity>
      </Swipeable>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />

      {/* HEADER */}
      <View style={styles.header}>
        <Text style={styles.title}>📇 Contacts</Text>
        <Text style={styles.subtitle}>
          Tap to view • Long press to favorite • Swipe for actions
        </Text>
      </View>

      <View style={styles.container}>
        {/* SEARCH */}
        <TextInput
          placeholder="Search contacts..."
          placeholderTextColor="rgba(255,255,255,0.6)"
          style={styles.searchInput}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />

        {/* LIST */}
        <FlatList
          data={filteredContacts}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 40 }}
        />
      </View>
    </SafeAreaView>
  );
}

/* -----------------------------------------------------------
   BLUE PREMIUM THEME STYLES + SWIPE ACTIONS
----------------------------------------------------------- */
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0a0f24',
  },
  header: {
    paddingVertical: 28,
    paddingHorizontal: 20,
    backgroundColor: '#1e3a8a',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.15)',
    elevation: 12,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  subtitle: {
    marginTop: 4,
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 10,
    backgroundColor: '#0f172a',
  },
  searchInput: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: '#ffffff',
    marginBottom: 16,
  },
  card: {
    flexDirection: 'row',
    padding: 14,
    borderRadius: 18,
    marginBottom: 14,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 10,
    elevation: 5,
  },
  favoriteCard: {
    borderColor: '#facc15',
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    marginRight: 14,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  infoContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
  },
  star: {
    marginLeft: 6,
    fontSize: 18,
  },
  phone: {
    marginTop: 4,
    color: 'rgba(255,255,255,0.9)',
    fontSize: 14,
  },
  email: {
    marginTop: 2,
    color: 'rgba(255,255,255,0.7)',
    fontSize: 13,
  },

  /* SWIPE ACTIONS */
  swipeActionWrapper: {
    justifyContent: 'center',
  },
  swipeAction: {
    width: 90,
    marginVertical: 7,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  callAction: {
    backgroundColor: '#22c55e',
  },
  messageAction: {
    backgroundColor: '#3b82f6',
  },
  swipeActionText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },
});
