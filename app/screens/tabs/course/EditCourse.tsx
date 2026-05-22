import DateTimePicker from '@react-native-community/datetimepicker';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, FlatList, Modal as ModalConfirm, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SelectList } from 'react-native-dropdown-select-list';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { heightPercentageToDP as hp, widthPercentageToDP as wp } from 'react-native-responsive-screen';
import { useDispatch } from 'react-redux';
import Icon from 'react-native-vector-icons/Ionicons';
import { BottomSheet, CourseMapPreview, Image, Loader, Modal } from '../../../components';
import Button from '../../../components/Button';
import DropDown from '../../../components/DropDown';
import Header from '../../../components/Header';
import Input from '../../../components/Input';
import { updateCourse } from '../../../redux/features/courseSlice';
import { AppDispatch } from '../../../redux/store';
import { Colors } from '../../../theme';
import { fenceTypes, Fonts, obstacleList, Screens } from '../../../utils';
import { CourseMapObstacle, normalizeCourseMapObstacles } from '../../../utils/courseMap';

type Obstacle = CourseMapObstacle & {
  fenceType: string;
  strides: string;
  line: string;
  riderNotes: string;
};

type EditCourseDraft = {
  name?: string;
  date?: string;
  venue?: string;
  timeAllowed?: string;
  image?: any;
  delImage?: boolean;
};

function EditCourse({ navigation, route }: any): React.JSX.Element {
  const dispatch = useDispatch<AppDispatch>();
  const { course } = route.params || {};
  const initialDraft: EditCourseDraft = route.params?.courseDraft || {};
  const [modalVisible, setModalVisible] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [courseId, setCourseId] = useState(course._id);
  const [currentIndex, setCurrentIndex] = useState<number | null>(null);
  const [name, setName] = useState(initialDraft.name || course.name);
  const [date, setDate] = useState(initialDraft.date || course.date); // Initialize with existing date
  const [venue, setVenue] = useState(initialDraft.venue || course.venue);
  const [timeAllowed, setTimeAllowed] = useState(initialDraft.timeAllowed || course.timeAllowed);
  const [image, setImage] = useState(initialDraft.image || {});
  const [delImage, setDelImage] = useState(initialDraft.delImage || false);

  const [fenceType, setFenceType] = useState('');
  const [stridesObj, setStridesObj] = useState({});
  const [fenceTypeObj, setfenceTypeObj] = useState({});
  const [strides, setStrides] = useState('');
  const [line, setLine] = useState('');
  const [riderNotes, setRiderNotes] = useState('');
  const [obstacles, setObstacles] = useState<Obstacle[]>(course.obstacles);
  const [show, setShow] = useState(false);
  const [loader, setLoader] = useState(false);
  const [loader2, setLoader2] = useState(false);
  const [selected1, setSelected1] = React.useState([]);
  const [selected2, setSelected2] = React.useState([]);
  const bottomSheetRef = useRef(null);
  const [message, setMessage] = useState('');
  const [isMediaVideo, setIsMediaVideo] = useState('');


  const [showMessage, setShowMessage] = useState(false);
  const onChange = (event, selectedDate) => {
    const currentDate = selectedDate || date;
    setShow(Platform.OS === 'ios');
    setDate(currentDate.toDateString());
  };
  useEffect(() => {
    const returnedDraft: EditCourseDraft | undefined = route.params?.courseDraft;
    if (returnedDraft) {
      setName(returnedDraft.name || course.name);
      setDate(returnedDraft.date || course.date);
      setVenue(returnedDraft.venue || course.venue);
      setTimeAllowed(returnedDraft.timeAllowed || course.timeAllowed);
      setImage(returnedDraft.image || {});
      setDelImage(Boolean(returnedDraft.delImage));
    }

    if (Array.isArray(route.params?.mapObstacles)) {
      setObstacles(normalizeCourseMapObstacles(route.params.mapObstacles));
    }
  }, [route.params?.mapUpdatedAt])

  useEffect(() => {
    const isVideo = /\.(mp4|mov|avi|mkv|webm)$/i.test(image);
    setIsMediaVideo(isVideo)
    setTimeout(() => {
      setLoader2(false)
    }, 500);
  }, [image])
  const openModalForEdit = (index: number) => {
    const obstacle = obstacles[index];
    let stridesObj = obstacleList.find(item => item.value === obstacle.strides)
    let fenceTypeObj = fenceTypes.find(item => item.value === obstacle.fenceType)
    setfenceTypeObj(fenceTypeObj)
    setStridesObj(stridesObj)
    setIsEditing(true);
    setModalVisible(true);
    setFenceType(obstacle.fenceType);
    setStrides(obstacle.strides);
    setLine(obstacle.line);
    setRiderNotes(obstacle.riderNotes);
    setCurrentIndex(index);
  };

  const addOrUpdateObstacle = () => {
    if (!fenceType || !strides) {
      if (Platform.OS === 'ios') {
        Alert.alert("Info", "Please fill obstacle details");
      }
      else {
        setShowMessage(true)
        setMessage('2:Please fill in all obstacle details')
      }
      return;
    }
    if (isEditing && currentIndex !== null) {
      const updatedObstacles = obstacles.map((item, index) =>
        index === currentIndex ? { ...item, fenceType, strides, line, riderNotes } : item
      );
      setObstacles(normalizeCourseMapObstacles(updatedObstacles));
      setIsEditing(false);
      setCurrentIndex(null);
    } else {
      const newObstacle = { fenceType, strides, line, riderNotes };
      setObstacles(normalizeCourseMapObstacles([...obstacles, newObstacle]));
    }
    setModalVisible(false);
    setFenceType('');
    setStrides('');
    setLine('');
    setRiderNotes('');
  };

  const renderObstacle = ({ item, index }: { item: Obstacle; index: number }) => (
    <DropDown item={item} index={index} onEdit={() => openModalForEdit(index)} />
  );

  const validateForm = () => {
    if (!name) {
      setMessage('2:Please enter the course name.')
      setShowMessage(true)
      return false;
    }
    if (!date) {
      setMessage('2:Please select a valid date.')
      setShowMessage(true)
      return false;
    }
    if (!venue) {
      setMessage('2:Please enter the venue.')
      setShowMessage(true)
      return false;
    }
    if (!timeAllowed) {
      setMessage('2:Please enter the maximum time allowed.')
      setShowMessage(true)
      return false;
    }
    return true;
  };
  const handleSaveChanges = async () => {
    setLoader(true);
    try {
      if (!validateForm()) {
        return;
      }

      const formdata = new FormData();
      image?.uri && formdata.append('courseImage', {
        uri: image?.uri,
        name: image?.fileName,
        type: image?.type,
      })

      delImage && !image?.uri && formdata.append("courseImage", '');
      formdata.append("date", date);
      formdata.append("venue", venue);
      formdata.append("obstacles", JSON.stringify(obstacles));
      formdata.append("name", name);
      formdata.append("timeAllowed", timeAllowed);
      await dispatch(
        updateCourse({
          courseId,
          courseData: formdata,
          navigation,
          setLoader,
          setShowMessage,
          setMessage,
        }),
      );
    } catch (error) {
      console.error('Failed to update course:', error);
      setMessage('2:Something went wrong.Try again');
      setShowMessage(true);
    } finally {
      setLoader(false);
    }
  };
  const addObstacle = () => {
    setfenceTypeObj({})
    setStridesObj({})
    setFenceType(null);
    setStrides(null);
    setRiderNotes(null);
    setCurrentIndex(null);
    setFenceType('');
    setStrides('');
    setLine('');
    setRiderNotes('');
    setIsEditing(false); setModalVisible(true)
  };

  const handleToggleBottomSheet = useCallback(() => {
    bottomSheetRef.current?.open();
  }, []);

  const openCourseMapBuilder = () => {
    navigation.navigate(Screens.CourseMapBuilder, {
      returnScreen: Screens.EditCourse,
      obstacles: normalizeCourseMapObstacles(obstacles),
      backgroundImage: image?.uri || course.courseImage,
      course,
      courseDraft: {
        name,
        date,
        venue,
        timeAllowed,
        image,
        delImage,
      },
    });
  };

  return (
    <View hide style={{ flex: 1, backgroundColor: Colors.secondary3 }}>
      <Header
        Title={'Edit Course Details'}
        navigation={navigation}
        onPressBack={() => navigation.navigate('Courses')} />
      <Loader loading={loader} />

      <KeyboardAwareScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: Platform.OS === 'ios' ? 0 : '5%' }}
        enableOnAndroid={true}
        enableAutomaticScroll={true}
        keyboardShouldPersistTaps="always"
        showsVerticalScrollIndicator={false}
        extraScrollHeight={Platform.select({ ios: 24, android: hp(14) })}
        extraHeight={Platform.select({ ios: 0, android: hp(13) })}
        enableResetScrollToCoords={false}
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      >
        <Modal
          visible={showMessage}
          setShowMessage={setShowMessage}
          message={message}
          onConfirm={() => { setDelImage(true), setImage('') }}
        />
        <View style={styles.container}>
          <Image
            handleToggleBottomSheet={handleToggleBottomSheet}
            onDelete={() => {
              setShowMessage(true), setMessage(`10:Are you sure you want to delete ?`)

            }}

            image={delImage ? image?.uri : image?.uri || course.courseImage}
            editable={true}
            loader={loader2} />
          <Input onChangeValue={setName}
            value={name}
            style={{ marginTop: hp(3) }}
            placeholderText='Name' />
          <View style={styles.inputContainer}>
            <Text style={styles.text}>{date ? date : 'Select Date'}</Text>
            <TouchableOpacity onPress={() => setShow(!show)}>
              <Icon
                name={show ? 'checkmark-done' : 'calendar-number-sharp'}
                size={hp(3)}
                color={Colors.accentDeep} />
            </TouchableOpacity>
          </View>
          {show && (
            <DateTimePicker
              value={new Date(date)}
              textColor={Colors.secondary3}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={onChange}
              minimumDate={new Date(2000, 0, 1)}
              maximumDate={new Date(2100, 11, 31)}
            />
          )}
          <Input
            onChangeValue={setVenue}
            value={venue}
            placeholderText='Venue' />
          <Input
            onChangeValue={setTimeAllowed}
            maxLength={15}
            value={timeAllowed}
            placeholderText='Maximum Time Allowed' />
          <TouchableOpacity style={styles.inputContainer}
            onPress={addObstacle}>
            <Text style={styles.text}>Add obstacle</Text>
            <Icon name={'add-circle-sharp'} size={hp(3)} color={Colors.accentDeep} />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.inputContainer, styles.mapBuilderButton]}
            onPress={openCourseMapBuilder}>
            <View>
              <Text style={styles.text}>Interactive map builder</Text>
              <Text style={styles.helperText}>Drag fences, connect lines, and save the ride path</Text>
            </View>
            <Icon name={'map-sharp'} size={hp(3)} color={Colors.ink} />
          </TouchableOpacity>

          <CourseMapPreview
            title="Course Map Draft"
            obstacles={obstacles}
            backgroundImage={image?.uri || course.courseImage}
            compact
            onPress={openCourseMapBuilder}
          />

          <FlatList
            data={obstacles}
            renderItem={renderObstacle}
            keyExtractor={(item, index) => index.toString()}
            contentContainerStyle={styles.flatlistContainer}
            scrollEnabled={false}
            nestedScrollEnabled={false}
            removeClippedSubviews={false}
          />

          <View style={styles.btn} >
            <Button onPress={handleSaveChanges} Title='SAVE CHANGES' textStyle={{ color: Colors.ink }}
              style={{ backgroundColor: Colors.accent, color: Colors.ink }} />
          </View>
          <ModalConfirm
            animationType="slide"
            transparent={true}
            visible={modalVisible}
            onRequestClose={() => setModalVisible(false)}
          >
            <View style={styles.modalView}>
              <View style={styles.modalContent}>
                <View style={{ flexDirection: 'row', width: wp(70) }}>
                  <Text style={styles.modalTitle}>{isEditing ? 'Edit Obstacle Details' : 'Add Obstacle Details'}</Text>
                  <TouchableOpacity onPress={() => setModalVisible(false)}>
                    <Icon name={'close-circle-sharp'} size={hp(3)} color={Colors.accentDeep} />
                  </TouchableOpacity>
                </View>
                <SelectList
                  setSelected={(val) => setSelected1(val)}
                  data={fenceTypes}
                  defaultOption={fenceTypeObj}
                  boxStyles={styles.inputContainer}
                  save="value"
                  inputStyles={{ color: fenceType ? Colors.neutral2 : Colors.neutral3, fontFamily: Fonts.regular }}
                  dropdownTextStyles={styles.ddtext}
                  dropdownStyles={styles.ddStyles}
                  onSelect={() => setFenceType(selected1)}
                  searchPlaceholder={'Fence Type'}
                  placeholder={'Fence Type'}
                />
                <SelectList
                  setSelected={(val) => setSelected2(val)}
                  data={obstacleList}
                  defaultOption={stridesObj}
                  boxStyles={styles.inputContainer}
                  save="value"
                  inputStyles={{ color: strides ? Colors.neutral2 : Colors.neutral3, fontFamily: Fonts.regular }}
                  dropdownTextStyles={styles.ddtext}
                  dropdownStyles={styles.ddStyles}
                  onSelect={() => { setStrides(selected2) }}
                  searchPlaceholder={'No of Strides'}
                  placeholder={'No of Strides'}
                />

                <Input
                  placeholderText='Rider Notes' multiLine={true}
                  onChangeValue={setRiderNotes}
                  value={riderNotes}
                  style={{ textAlignVertical: 'top' }} />
                <TouchableOpacity style={styles.saveButton} onPress={addOrUpdateObstacle}>
                  <Text style={styles.saveButtonText}>{isEditing ? 'Update' : 'Save'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ModalConfirm>

        </View>

      </KeyboardAwareScrollView>

      <BottomSheet setImage={setImage}
        bottomSheetRef={bottomSheetRef}
        navigation={navigation}
        setLoader={setLoader2} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flex: 1,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    minHeight: hp(80),
  },
  content: {
    padding: hp('2%'),
    paddingBottom: hp('10%'),
    alignItems: 'center',
  },
  inputContainer: {
    backgroundColor: Colors.surface,
    borderColor: 'rgba(16, 17, 20, 0.08)',
    borderWidth: 1,

    borderRadius: hp(2.5),
    paddingLeft: wp('5%'),
    width: wp('85%'),
    height: hp('7%'),
    alignSelf: 'center',
    marginTop: hp('1%'),
    fontFamily: Fonts.regular,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: wp('5%'),
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 2,
  },
  ddtext: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',

  },
  ddStyles: { backgroundColor: Colors.surface, height: hp(15), borderColor: Colors.accent },

  modalView: {
    flex: 1,
    justifyContent: 'center',
    paddingBottom: Platform.OS === 'ios' ? hp(25) : 0,
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.52)',
  },
  modalContent: {
    width: wp('90%'),
    backgroundColor: Colors.surface,
    borderRadius: hp(3),
    padding: hp(2),
    alignItems: 'center',
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 10,
  },
  modalTitle: {
    fontFamily: Fonts.bold,
    fontWeight: 'bold',

    fontSize: hp(2.2),
    marginBottom: hp(2),
    width: wp(70),
    textAlign: 'center',
  },
  saveButton: {
    backgroundColor: Colors.accent,
    borderRadius: hp(2),
    padding: hp(1.5),
    width: wp('40%'),
    alignItems: 'center',
    marginTop: hp(3),
  },
  saveButtonText: {
    color: Colors.ink,
    fontSize: hp(2.2),
    fontFamily: Fonts.regular,
  },
  flatlistContainer: {
    marginTop: hp(2),
    paddingHorizontal: wp('5%'),
    marginBottom: hp(2),
  },
  imageTitle: {
    fontFamily: Fonts.bold,
    fontWeight: 'bold',

    fontSize: hp(2),
    marginTop: hp(3),
    color: Colors.ink,
  },
  topImage: {
    resizeMode: 'contain',
    maxHeight: hp(45), width: wp(90),
    minHeight: hp(25), alignItems: 'center', justifyContent: 'center',
  },
  text: {
    fontFamily: Fonts.regular,
    color: Colors.ink,
  },
  helperText: {
    fontFamily: Fonts.regular,
    color: Colors.inkMuted,
    fontSize: wp(2.7),
    marginTop: hp(0.25),
    maxWidth: wp(64),
  },
  mapBuilderButton: {
    backgroundColor: Colors.accent,
    height: hp(8),
  },
  btn: {
    height: hp(20),
    marginBottom: hp(5)
  },
  pickerText: {
    fontFamily: Fonts.regular,
    color: Colors.ink,
    width: wp(75),
    fontSize: wp(3.5),
  },
  dropdownText: {
    fontFamily: Fonts.regular,
    color: Colors.ink,
    fontSize: wp(4),
  },
  dropdown: {
    width: wp(75),
    borderRadius: 5,
    color: Colors.primary4,
  },
});

export default EditCourse;
