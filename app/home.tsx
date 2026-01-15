
import React, { useState, useEffect, useCallback, createContext, useContext, useRef } from 'react';
import { View, Text, TextInput, StyleSheet, Modal, TouchableOpacity, RefreshControl, LayoutAnimation, UIManager, Platform, Switch, Animated } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SwipeListView } from 'react-native-swipe-list-view';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// --- THEME --- //
const lightColors = {
  background: '#F5F5F7', // Off-white
  text: '#1A1A1A',
  primary: '#D32F2F',   // A strong red
  card: '#FFFFFF',
  input: '#F0F0F0',
  placeholder: '#A0A0A0',
  buttonText: '#FFFFFF',
  emptyText: '#A0A0A0',
  shadow: '#000000',
  delete: '#B71C1C',   // Darker red for delete
  edit: '#4CAF50',      // A contrasting green for edit
};

const darkColors = {
  background: '#121212',
  text: '#EAEAEA',
  primary: '#E53935',   // A vibrant red for dark mode
  card: '#1E1E1E',
  input: '#2C2C2C',
  placeholder: '#707070',
  buttonText: '#FFFFFF',
  emptyText: '#707070',
  shadow: '#FFFFFF',
  delete: '#CF6679',
  edit: '#03DAC6',
};

const ThemeContext = createContext({
  theme: 'light',
  colors: lightColors,
  toggleTheme: () => {},
});

const useTheme = () => useContext(ThemeContext);

const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [theme, setTheme] = useState('light');

  useEffect(() => {
    const loadTheme = async () => {
      const savedTheme = await AsyncStorage.getItem('theme');
      if (savedTheme) {
        setTheme(savedTheme);
      }
    };
    loadTheme();
  }, []);

  const toggleTheme = async () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    await AsyncStorage.setItem('theme', newTheme);
  };

  const colors = theme === 'light' ? lightColors : darkColors;

  return (
    <ThemeContext.Provider value={{ theme, colors, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

const App = () => {
  return (
    <ThemeProvider>
      <HomeScreen />
    </ThemeProvider>
  );
}

// --- MAIN APP --- //
const HomeScreen = () => {
  const { colors, theme, toggleTheme } = useTheme();
  const styles = getStyles(colors);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const [items, setItems] = useState<any[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredItems, setFilteredItems] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [sortOrder, setSortOrder] = useState('asc');

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800, // Slightly faster fade-in
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  const getItems = async () => {
    const jsonValue = await AsyncStorage.getItem('items');
    const storedItems = jsonValue != null ? JSON.parse(jsonValue) : [];
    setItems(storedItems);
  };

  useEffect(() => {
    getItems();
  }, []);

  useEffect(() => {
    const sortedItems = [...items].sort((a, b) => {
      if (sortOrder === 'asc') {
        return a.name.localeCompare(b.name);
      } else {
        return b.name.localeCompare(a.name);
      }
    });

    const filtered = sortedItems.filter(
      (item) =>
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase())
    );
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setFilteredItems(filtered.map(item => ({...item, key: item.id})) );
  }, [items, searchQuery, sortOrder]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await getItems();
    setRefreshing(false);
  }, []);

  const handleAdd = async () => {
    const newItem = { id: Date.now().toString(), name, description };
    const newItems = [...items, newItem];
    const jsonValue = JSON.stringify(newItems);
    await AsyncStorage.setItem('items', jsonValue);
    setItems(newItems);
    setName('');
    setDescription('');
    setModalVisible(false);
  };

  const handleUpdate = async () => {
    if (!selectedItem) return;
    const newItems = items.map((item) =>
      item.id === selectedItem.id ? { ...item, name, description } : item
    );
    const jsonValue = JSON.stringify(newItems);
    await AsyncStorage.setItem('items', jsonValue);
    setItems(newItems);
    setName('');
    setDescription('');
    setSelectedItem(null);
    setModalVisible(false);
  };

  const handleDelete = async (id: string) => {
    const newItems = items.filter((item) => item.id !== id);
    const jsonValue = JSON.stringify(newItems);
    await AsyncStorage.setItem('items', jsonValue);
    setItems(newItems);
  };

  const openModal = (item: any) => {
    if (item) {
      setSelectedItem(item);
      setName(item.name);
      setDescription(item.description);
    } else {
      setSelectedItem(null);
      setName('');
      setDescription('');
    }
    setModalVisible(true);
  };

  const toggleSortOrder = () => {
    setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
  };

  const renderItem = ({ item }: { item: any }) => (
    <Animated.View style={{ opacity: fadeAnim }}>
        <View style={styles.itemContainer}>
            <Text style={styles.itemName}>{item.name}</Text>
            <Text style={styles.itemDescription}>{item.description}</Text>
        </View>
    </Animated.View>
  );

    const renderHiddenItem = (data: any, rowMap: any) => (
        <View style={styles.rowBack}>
            <TouchableOpacity
                style={[styles.backRightBtn, styles.backRightBtnLeft]}
                onPress={() => {
                    openModal(data.item);
                    rowMap[data.item.key].closeRow();
                }}
            >
                <Text style={styles.backTextWhite}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity
                style={[styles.backRightBtn, styles.backRightBtnRight]}
                onPress={() => handleDelete(data.item.id)}
            >
                <Text style={styles.backTextWhite}>Delete</Text>
            </TouchableOpacity>
        </View>
    );

  const renderEmptyComponent = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyText}>
        {searchQuery ? 'No results found' : 'No items yet. Add one to get started!'}
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
        <View style={styles.header}>
            <Text style={styles.title}>idbase asessment</Text>
            <Switch
                trackColor={{ false: '#767577', true: colors.primary }}
                thumbColor={theme === 'dark' ? colors.primary : '#f4f3f4'}
                ios_backgroundColor="#3e3e3e"
                onValueChange={toggleTheme}
                value={theme === 'dark'}
            />
        </View>
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchBar}
          placeholder="Search items..."
          placeholderTextColor={colors.placeholder}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        <TouchableOpacity onPress={toggleSortOrder} style={styles.sortButton}>
          <Text style={styles.sortButtonText}>{sortOrder === 'asc' ? 'A-Z' : 'Z-A'}</Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.instructionalText}>Swipe items left to edit or delete.</Text>
      <SwipeListView
        data={filteredItems}
        renderItem={renderItem}
        renderHiddenItem={renderHiddenItem}
        rightOpenValue={-150}
        previewRowKey={filteredItems[0]?.key}
        previewOpenValue={-40}
        previewOpenDelay={3000}
        swipeToOpenPercent={10}
        swipeToClosePercent={10}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={renderEmptyComponent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary}/>}
      />
      <TouchableOpacity
        style={styles.addButton}
        onPress={() => openModal(null)}
      >
        <Text style={styles.addButtonText}>+</Text>
      </TouchableOpacity>
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(!modalVisible)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalView}>
            <Text style={styles.modalText}>{selectedItem ? 'Edit Item' : 'Add New Item'}</Text>
            <View style={styles.inputContainer}>
              <TextInput
                style={styles.input}
                placeholder="Enter name"
                placeholderTextColor={colors.placeholder}
                value={name}
                onChangeText={setName}
                maxLength={50}
              />
              <Text style={styles.charCounter}>{name.length} / 50</Text>
            </View>
            <View style={styles.inputContainer}>
              <TextInput
                style={styles.input}
                placeholder="Enter description"
                placeholderTextColor={colors.placeholder}
                value={description}
                onChangeText={setDescription}
                maxLength={200}
              />
              <Text style={styles.charCounter}>{description.length} / 200</Text>
            </View>
            <View style={styles.modalButtons}>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={[styles.button, styles.cancelButton]}>
                <Text style={[styles.buttonText, styles.cancelButtonText]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={selectedItem ? handleUpdate : handleAdd} style={[styles.button, styles.saveButton]}>
                <Text style={styles.buttonText}>{selectedItem ? 'Update' : 'Add'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

// --- STYLES --- //
const getStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 40, 
    paddingBottom: 20,
  },
  title: {
    fontSize: 28, 
    fontWeight: 'bold',
    color: colors.text,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  instructionalText: {
    color: colors.placeholder,
    textAlign: 'center',
    marginBottom: 15,
    fontSize: 14,
  },
  searchBar: {
    flex: 1,
    height: 50,
    backgroundColor: colors.card,
    borderRadius: 12,
    paddingHorizontal: 20,
    fontSize: 16,
    color: colors.text,
    elevation: 3,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
  },
  sortButton: {
    marginLeft: 12,
    height: 50,
    width: 50,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    elevation: 3,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
  },
  sortButtonText: {
    color: colors.primary,
    fontWeight: 'bold',
    fontSize: 16,
  },
  listContainer: {
    paddingTop: 10,
    paddingBottom: 100,
  },
  itemContainer: {
    padding: 20,
    marginBottom: 15,
    backgroundColor: colors.card,
    borderRadius: 16,
    elevation: 2,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    minHeight: 80,
  },
  itemName: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
  },
  itemDescription: {
    fontSize: 14,
    color: colors.placeholder,
    marginTop: 6,
  },
  addButton: {
    position: 'absolute',
    bottom: 40,
    right: 30,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 5,
  },
  addButtonText: {
    fontSize: 32,
    color: colors.buttonText,
    fontWeight: 'normal',
    lineHeight: 36, 
  },
  // Modal Styles
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
  },
  modalView: {
    width: '90%',
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 30,
    elevation: 10,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
  },
  modalText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 25,
    textAlign: 'center',
  },
  inputContainer: {
    width: '100%',
    marginBottom: 20,
  },
  input: {
    width: '100%',
    height: 55,
    backgroundColor: colors.input,
    borderRadius: 12,
    paddingHorizontal: 20,
    fontSize: 16,
    color: colors.text,
    borderWidth: 1,
    borderColor: theme === 'light' ? '#E0E0E0' : '#333333',
  },
  charCounter: {
    textAlign: 'right',
    fontSize: 12,
    color: colors.placeholder,
    marginTop: 8,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    width: '100%',
    marginTop: 20,
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 12,
    marginLeft: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveButton: {
    backgroundColor: colors.primary,
  },
  cancelButton: {
    backgroundColor: 'transparent',
  },
  buttonText: {
    color: colors.buttonText,
    fontWeight: 'bold',
    textAlign: 'center',
    fontSize: 16,
  },
  cancelButtonText: {
    color: colors.placeholder,
  },
  // Swipe List Styles
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 60,
  },
  emptyText: {
    fontSize: 16,
    color: colors.emptyText,
  },
  rowBack: {
    alignItems: 'center',
    backgroundColor: colors.background,
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 15,
    borderRadius: 16,
  },
  backRightBtn: {
    alignItems: 'center',
    bottom: 0,
    justifyContent: 'center',
    position: 'absolute',
    top: 0,
    width: 75,
  },
  backRightBtnLeft: {
    backgroundColor: colors.edit,
    right: 75,
  },
  backRightBtnRight: {
    backgroundColor: colors.delete,
    right: 0,
    borderTopRightRadius: 16,
    borderBottomRightRadius: 16,
  },
  backTextWhite: {
    color: colors.buttonText,
    fontWeight: 'bold'
  },
});

export default App;
