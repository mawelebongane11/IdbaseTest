
import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, Button, FlatList, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import { getFirestore, collection, getDocs, addDoc, doc, updateDoc, deleteDoc } from 'firebase/firestore';

const HomeScreen = () => {
  const [items, setItems] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);

  const db = getFirestore();
  const itemsCollection = collection(db, 'items');

  useEffect(() => {
    const getItems = async () => {
      const data = await getDocs(itemsCollection);
      setItems(data.docs.map((doc) => ({ ...doc.data(), id: doc.id })));
    };

    getItems();
  }, []);

  const handleAdd = async () => {
    await addDoc(itemsCollection, { name, description });
    setName('');
    setDescription('');
    setModalVisible(false);
    // Refresh list
    const data = await getDocs(itemsCollection);
    setItems(data.docs.map((doc) => ({ ...doc.data(), id: doc.id })));
  };

  const handleUpdate = async () => {
    const itemDoc = doc(db, 'items', selectedItem.id);
    await updateDoc(itemDoc, { name, description });
    setName('');
    setDescription('');
    setSelectedItem(null);
    setModalVisible(false);
    // Refresh list
    const data = await getDocs(itemsCollection);
    setItems(data.docs.map((doc) => ({ ...doc.data(), id: doc.id })));
  };

  const handleDelete = async (id) => {
    const itemDoc = doc(db, 'items', id);
    await deleteDoc(itemDoc);
    // Refresh list
    const data = await getDocs(itemsCollection);
    setItems(data.docs.map((doc) => ({ ...doc.data(), id: doc.id })));
  };

  const openModal = (item) => {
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

  const renderItem = ({ item }) => (
    <View style={styles.itemContainer}>
      <View>
        <Text style={styles.itemName}>{item.name}</Text>
        <Text style={styles.itemDescription}>{item.description}</Text>
      </View>
      <View style={styles.itemButtons}>
        <Button title="Edit" onPress={() => openModal(item)} color="#000000" />
        <Button title="Delete" onPress={() => handleDelete(item.id)} color="#ff0000" />
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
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
        onRequestClose={() => {
          setModalVisible(!modalVisible);
        }}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalView}>
            <Text style={styles.modalText}>{selectedItem ? 'Edit Item' : 'Add Item'}</Text>
            <TextInput
              style={styles.input}
              placeholder="Name"
              value={name}
              onChangeText={setName}
            />
            <TextInput
              style={styles.input}
              placeholder="Description"
              value={description}
              onChangeText={setDescription}
            />
            <View style={styles.modalButtons}>
              <Button title={selectedItem ? 'Update' : 'Add'} onPress={selectedItem ? handleUpdate : handleAdd} color="#000000" />
              <Button title="Cancel" onPress={() => setModalVisible(false)} color="#ff0000" />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  itemContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#cccccc',
    backgroundColor: '#f8f8f8',
  },
  itemName: {
    fontSize: 18,
    color: '#000000',
  },
  itemDescription: {
    fontSize: 14,
    color: '#666666',
  },
  itemButtons: {
    flexDirection: 'row',
  },
  addButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#ff0000',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
  },
  addButtonText: {
    fontSize: 30,
    color: '#ffffff',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalView: {
    width: '80%',
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalText: {
    fontSize: 20,
    marginBottom: 15,
  },
  input: {
    width: '100%',
    height: 40,
    borderColor: '#000000',
    borderWidth: 1,
    borderRadius: 5,
    marginBottom: 10,
    paddingHorizontal: 10,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
});

export default HomeScreen;
