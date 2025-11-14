import 'react-native-gesture-handler';
import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  SafeAreaView,
  View,
  Text,
  SectionList,
  StyleSheet,
  Image,
  TouchableOpacity,
  TextInput,
  Linking,
  Modal,
  Pressable,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Swipeable, RectButton } from 'react-native-gesture-handler';

import contacts from './contact_sample_data.json';

/* --------------------------- Themes (light/dark) --------------------------- */

const LIGHT_THEME = {
  bgPrimary: '#f3f4f6',
  bgSecondary: '#ffffff',
  headerBg: '#1e40af',
  textPrimary: '#111827',
  textSecondary: '#4b5563',
  sectionBg: '#e5e7eb',
  sectionBorder: '#3b82f6',
  cardBg: '#ffffff',
  cardBorder: 'rgba(15,23,42,0.15)',
  inputBg: '#e5e7eb',
  inputBorder: 'rgba(15,23,42,0.2)',
  chipBg: '#e5e7eb',
};

const DARK_THEME = {
  bgPrimary: '#0a0f24',
  bgSecondary: '#0f172a',
  headerBg: '#1e3a8a',
  textPrimary: '#f9fafb',
  textSecondary: '#9ca3af',
  sectionBg: 'rgba(255,255,255,0.08)',
  sectionBorder: '#3b82f6',
  cardBg: 'rgba(255,255,255,0.12)',
  cardBorder: 'rgba(255,255,255,0.25)',
  inputBg: 'rgba(255,255,255,0.12)',
  inputBorder: 'rgba(255,255,255,0.25)',
  chipBg: 'rgba(15,23,42,0.7)',
};

/* --------------------- Group contacts by first letter ---------------------- */

const groupContactsByLetter = (data) => {
  const grouped = {};

  data.forEach((item) => {
    if (!item.name || typeof item.name !== 'string') return;
    const letter = item.name.trim()[0]?.toUpperCase();
    if (!letter) return;

    if (!grouped[letter]) grouped[letter] = [];
    grouped[letter].push(item);
  });

  return Object.keys(grouped)
    .sort()
    .map((letter) => ({
      title: letter,
      data: grouped[letter].sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
    }));
};

export default function App() {
  const [contactList, setContactList] = useState(contacts);
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [isDark, setIsDark] = useState(true);

  const [modalVisible, setModalVisible] = useState(false);
  const [selectedContact, setSelectedContact] = useState(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editAddress, setEditAddress] = useState('');

  const [showScrollTop, setShowScrollTop] = useState(false);

  const sectionListRef = useRef(null);
  const theme = isDark ? DARK_THEME : LIGHT_THEME;

  /* --------------------------- Load from storage --------------------------- */

  useEffect(() => {
    const loadData = async () => {
      try {
        const storedContacts = await AsyncStorage.getItem('contacts');
        const storedFavorites = await AsyncStorage.getItem('favorites');

        if (storedContacts) {
          setContactList(JSON.parse(storedContacts));
        }
        if (storedFavorites) {
          setFavoriteIds(JSON.parse(storedFavorites));
        }
      } catch (e) {
        setContactList(contacts);
      }
    };
    loadData();
  }, []);

  /* ----------------------------- Save to storage --------------------------- */

  useEffect(() => {
    AsyncStorage.setItem('contacts', JSON.stringify(contactList)).catch(
      () => {}
    );
  }, [contactList]);

  useEffect(() => {
    AsyncStorage.setItem('favorites', JSON.stringify(favoriteIds)).catch(
      () => {}
    );
  }, [favoriteIds]);

  /* ---------------------------- Actions & helpers -------------------------- */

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

  const openContactModal = (item) => {
    setSelectedContact(item);
    setEditName(item.name);
    setEditPhone(item.phone);
    setEditEmail(item.email);
    setEditAddress(item.address);
    setModalVisible(true);
  };

  const handleToggleFavorite = (id) => {
    setFavoriteIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id]
    );
  };

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 600);
  };

  const handleSaveContact = () => {
    if (!selectedContact) return;
    setContactList((prev) =>
      prev.map((c) =>
        c.id === selectedContact.id
          ? {
              ...c,
              name: editName.trim(),
              phone: editPhone.trim(),
              email: editEmail.trim(),
              address: editAddress.trim(),
            }
          : c
      )
    );
    setModalVisible(false);
  };

  const handleDeleteContact = () => {
    if (!selectedContact) return;
    setContactList((prev) =>
      prev.filter((c) => c.id !== selectedContact.id)
    );
    setFavoriteIds((prev) =>
      prev.filter((id) => id !== selectedContact.id)
    );
    setModalVisible(false);
  };

  const scrollToTop = () => {
    sectionListRef.current?.scrollToLocation({
      sectionIndex: 0,
      itemIndex: 0,
      animated: true,
    });
  };

  const scrollToSection = (letter, sections) => {
    const index = sections.findIndex(
      (s) => s.title === letter
    );
    if (index !== -1) {
      sectionListRef.current?.scrollToLocation({
        sectionIndex: index,
        itemIndex: 0,
        animated: true,
      });
    }
  };

  /* ----------------------- Filtered list + sections ------------------------ */

  const filteredContacts = useMemo(() => {
    const text = searchQuery.toLowerCase().trim();
    if (!text) return contactList;
    return contactList.filter((c) =>
      c.name.toLowerCase().includes(text)
    );
  }, [searchQuery, contactList]);

  const sections = useMemo(
    () => groupContactsByLetter(filteredContacts),
    [filteredContacts]
  );

  const sectionTitles = sections.map((s) => s.title);

  /* ------------------------------ Render items ----------------------------- */

  const renderItem = ({ item }) => {
    const isFavorite = favoriteIds.includes(item.id);

    const renderLeftActions = () => (
      <View style={styles.swipeActionWrapper}>
        <RectButton
          style={[styles.swipeAction, styles.callAction]}
          onPress={() => handleCall(item.phone)}
        >
          <Text style={styles.swipeActionText}>Call</Text>
        </RectButton>
      </View>
    );

    const renderRightActions = () => (
      <View style={styles.swipeActionWrapper}>
        <RectButton
          style={[styles.swipeAction, styles.messageAction]}
          onPress={() => handleMessage(item.phone)}
        >
          <Text style={styles.swipeActionText}>Message</Text>
        </RectButton>
      </View>
    );

    return (
      <Swipeable
        renderLeftActions={renderLeftActions}
        renderRightActions={renderRightActions}
        overshootLeft={false}
        overshootRight={false}
        onSwipeableLeftOpen={() => handleCall(item.phone)}
        onSwipeableRightOpen={() => handleMessage(item.phone)}
      >
        <TouchableOpacity
          activeOpacity={0.9}
          style={[
            styles.card,
            {
              backgroundColor: theme.cardBg,
              borderColor: isFavorite
                ? '#facc15'
                : theme.cardBorder,
            },
          ]}
          onPress={() => openContactModal(item)}
          onLongPress={() => handleToggleFavorite(item.id)}
        >
          <Image source={{ uri: item.avatar }} style={styles.avatar} />

          <View style={styles.infoContainer}>
            <View style={styles.nameRow}>
              <Text
                style={[
                  styles.name,
                  { color: theme.textPrimary },
                ]}
              >
                {item.name}
              </Text>
              {isFavorite && <Text style={styles.star}>⭐</Text>}
            </View>

            <Text
              style={[
                styles.phone,
                { color: theme.textSecondary },
              ]}
            >
              📞 {item.phone}
            </Text>
            <Text
              style={[
                styles.email,
                { color: theme.textSecondary },
              ]}
            >
              ✉️ {item.email}
            </Text>
          </View>
        </TouchableOpacity>
      </Swipeable>
    );
  };

  const renderSectionHeader = ({ section: { title } }) => (
    <View
      style={[
        styles.sectionHeader,
        {
          backgroundColor: theme.sectionBg,
          borderLeftColor: theme.sectionBorder,
        },
      ]}
    >
      <Text
        style={[
          styles.sectionHeaderText,
          { color: theme.textPrimary },
        ]}
      >
        {title}
      </Text>
    </View>
  );

  const keyExtractor = (item) => item.id;

  /* --------------------------------- UI ----------------------------------- */

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme.bgPrimary },
      ]}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* HEADER */}
      <View
        style={[
          styles.header,
          { backgroundColor: theme.headerBg },
        ]}
      >
        <View>
          <Text style={styles.title}>📇 Contacts</Text>
          <Text style={styles.subtitle}>
            Alphabetical sections • Tap to view • Long press
            to favorite • Swipe for actions
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => setIsDark((prev) => !prev)}
          style={styles.modeToggle}
        >
          <Text style={styles.modeToggleText}>
            {isDark ? '☀️' : '🌙'}
          </Text>
        </TouchableOpacity>
      </View>

      <View
        style={[
          styles.container,
          { backgroundColor: theme.bgSecondary },
        ]}
      >
        {/* SEARCH */}
        <TextInput
          placeholder="Search contacts..."
          placeholderTextColor={
            isDark
              ? 'rgba(255,255,255,0.6)'
              : 'rgba(55,65,81,0.7)'
          }
          style={[
            styles.searchInput,
            {
              backgroundColor: theme.inputBg,
              borderColor: theme.inputBorder,
              color: theme.textPrimary,
            },
          ]}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />

        {/* SECTION LIST */}
        <SectionList
          ref={sectionListRef}
          sections={sections}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          renderSectionHeader={renderSectionHeader}
          stickySectionHeadersEnabled={false}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 60 }}
          scrollEventThrottle={16}
          onScroll={({ nativeEvent }) => {
            const y = nativeEvent.contentOffset.y;
            if (y > 250 && !showScrollTop) setShowScrollTop(true);
            if (y <= 250 && showScrollTop) setShowScrollTop(false);
          }}
        />

        {/* A–Z QUICK INDEX */}
        {sectionTitles.length > 0 && (
          <View style={styles.indexContainer}>
            {sectionTitles.map((letter) => (
              <TouchableOpacity
                key={letter}
                style={[
                  styles.indexLetterWrapper,
                  { backgroundColor: theme.chipBg },
                ]}
                onPress={() =>
                  scrollToSection(letter, sections)
                }
              >
                <Text
                  style={[
                    styles.indexLetter,
                    { color: theme.textPrimary },
                  ]}
                >
                  {letter}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* BACK TO TOP BUTTON */}
        {showScrollTop && (
          <TouchableOpacity
            style={styles.scrollTopButton}
            onPress={scrollToTop}
            activeOpacity={0.8}
          >
            <Text style={styles.scrollTopText}>⬆ Top</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* CONTACT DETAILS MODAL */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalContent,
              {
                backgroundColor: theme.bgSecondary,
                borderColor: theme.cardBorder,
              },
            ]}
          >
            {selectedContact && (
              <>
                <View style={styles.modalHeaderRow}>
                  <Text
                    style={[
                      styles.modalTitle,
                      { color: theme.textPrimary },
                    ]}
                  >
                    Contact details
                  </Text>
                  <Pressable
                    onPress={() => setModalVisible(false)}
                  >
                    <Text style={styles.modalClose}>✖</Text>
                  </Pressable>
                </View>

                <View style={styles.modalAvatarRow}>
                  <Image
                    source={{ uri: selectedContact.avatar }}
                    style={styles.modalAvatar}
                  />
                  <View>
                    <Text
                      style={[
                        styles.modalName,
                        { color: theme.textPrimary },
                      ]}
                    >
                      {selectedContact.name}
                    </Text>
                    {favoriteIds.includes(
                      selectedContact.id
                    ) && (
                      <Text style={styles.modalFavorite}>
                        ⭐ Favorite
                      </Text>
                    )}
                  </View>
                </View>

                {/* Editable fields */}
                <Text
                  style={[
                    styles.modalLabel,
                    { color: theme.textSecondary },
                  ]}
                >
                  Name
                </Text>
                <TextInput
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: theme.inputBg,
                      borderColor: theme.inputBorder,
                      color: theme.textPrimary,
                    },
                  ]}
                  value={editName}
                  onChangeText={setEditName}
                />

                <Text
                  style={[
                    styles.modalLabel,
                    { color: theme.textSecondary },
                  ]}
                >
                  Phone
                </Text>
                <TextInput
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: theme.inputBg,
                      borderColor: theme.inputBorder,
                      color: theme.textPrimary,
                    },
                  ]}
                  value={editPhone}
                  onChangeText={setEditPhone}
                  keyboardType="phone-pad"
                />

                <Text
                  style={[
                    styles.modalLabel,
                    { color: theme.textSecondary },
                  ]}
                >
                  Email
                </Text>
                <TextInput
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: theme.inputBg,
                      borderColor: theme.inputBorder,
                      color: theme.textPrimary,
                    },
                  ]}
                  value={editEmail}
                  onChangeText={setEditEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />

                <Text
                  style={[
                    styles.modalLabel,
                    { color: theme.textSecondary },
                  ]}
                >
                  Address
                </Text>
                <TextInput
                  style={[
                    styles.modalInput,
                    {
                      backgroundColor: theme.inputBg,
                      borderColor: theme.inputBorder,
                      color: theme.textPrimary,
                    },
                  ]}
                  value={editAddress}
                  onChangeText={setEditAddress}
                />

                {/* Action buttons */}
                <View style={styles.modalActionsRow}>
                  <TouchableOpacity
                    style={[
                      styles.modalActionButton,
                      { backgroundColor: '#22c55e' },
                    ]}
                    onPress={() => handleCall(editPhone)}
                  >
                    <Text style={styles.modalActionText}>
                      Call
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.modalActionButton,
                      { backgroundColor: '#3b82f6' },
                    ]}
                    onPress={() => handleMessage(editPhone)}
                  >
                    <Text style={styles.modalActionText}>
                      Message
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.modalActionButton,
                      { backgroundColor: '#f97316' },
                    ]}
                    onPress={() => handleEmail(editEmail)}
                  >
                    <Text style={styles.modalActionText}>
                      Email
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Save / Delete */}
                <View style={styles.modalFooterRow}>
                  <TouchableOpacity
                    style={[
                      styles.modalFooterButton,
                      {
                        backgroundColor: '#ef4444',
                      },
                    ]}
                    onPress={handleDeleteContact}
                  >
                    <Text style={styles.modalFooterText}>
                      Delete
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.modalFooterButton,
                      {
                        backgroundColor: '#10b981',
                      },
                    ]}
                    onPress={handleSaveContact}
                  >
                    <Text style={styles.modalFooterText}>
                      Save
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

/* ------------------------------- STYLES ------------------------------- */

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    paddingVertical: 24,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.15)',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.35,
        shadowOffset: { width: 0, height: 8 },
        shadowRadius: 12,
      },
      android: {
        elevation: 10,
      },
    }),
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  subtitle: {
    marginTop: 4,
    fontSize: 13,
    color: 'rgba(255,255,255,0.85)',
  },
  modeToggle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(15,23,42,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12, // moved a bit to the left
  },
  modeToggleText: {
    fontSize: 20,
  },
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  searchInput: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 9,
    fontSize: 14,
    marginBottom: 10,
  },
  sectionHeader: {
    marginTop: 8,
    marginBottom: 4,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderLeftWidth: 4,
    borderRadius: 6,
  },
  sectionHeaderText: {
    fontSize: 18,
    fontWeight: '700',
  },
  card: {
    flexDirection: 'row',
    padding: 14,
    borderRadius: 18,
    marginBottom: 10,
    borderWidth: 1,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.25,
        shadowOffset: { width: 0, height: 6 },
        shadowRadius: 10,
      },
      android: {
        elevation: 5,
      },
    }),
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
  },
  star: {
    marginLeft: 6,
    fontSize: 18,
  },
  phone: {
    marginTop: 4,
    fontSize: 14,
  },
  email: {
    marginTop: 2,
    fontSize: 13,
  },

  /* A–Z index */
  indexContainer: {
    position: 'absolute',
    right: 4,
    top: 80,
    bottom: 80,
    justifyContent: 'center',
    alignItems: 'center',
  },
  indexLetterWrapper: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
    marginVertical: 1,
  },
  indexLetter: {
    fontSize: 11,
    fontWeight: '600',
  },

  /* Scroll-to-top button */
  scrollTopButton: {
    position: 'absolute',
    right: 18,
    bottom: 18,
    backgroundColor: '#2563eb',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.3,
        shadowOffset: { width: 0, height: 4 },
        shadowRadius: 8,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  scrollTopText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },

  /* Modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  modalContent: {
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  modalClose: {
    fontSize: 18,
    color: '#9ca3af',
  },
  modalAvatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    marginRight: 12,
  },
  modalName: {
    fontSize: 18,
    fontWeight: '700',
  },
  modalFavorite: {
    marginTop: 4,
    color: '#facc15',
    fontWeight: '600',
  },
  modalLabel: {
    marginTop: 4,
    fontSize: 12,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 14,
    marginTop: 2,
  },
  modalActionsRow: {
    flexDirection: 'row',
    marginTop: 14,
    justifyContent: 'space-between',
  },
  modalActionButton: {
    flex: 1,
    marginHorizontal: 3,
    paddingVertical: 8,
    borderRadius: 999,
    alignItems: 'center',
  },
  modalActionText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },
  modalFooterRow: {
    flexDirection: 'row',
    marginTop: 12,
    justifyContent: 'space-between',
  },
  modalFooterButton: {
    flex: 1,
    marginHorizontal: 3,
    paddingVertical: 9,
    borderRadius: 999,
    alignItems: 'center',
  },
  modalFooterText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },

  /* Swipe actions */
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
