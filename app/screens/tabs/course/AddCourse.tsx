


import DateTimePicker from '@react-native-community/datetimepicker';
import React, { useEffect, useState } from 'react';
import { Alert, FlatList, Keyboard, Modal as Modal1, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SelectList } from 'react-native-dropdown-select-list';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import LinearGradient from 'react-native-linear-gradient';
import { heightPercentageToDP as hp, widthPercentageToDP as wp } from 'react-native-responsive-screen';
import Icon from 'react-native-vector-icons/Ionicons';
import { useDispatch } from 'react-redux';
import { CourseMapPreview, Image, Loader, Modal } from '../../../components';
import Button from '../../../components/Button';
import DropDown from '../../../components/DropDown';
import Header from '../../../components/Header';
import Input from '../../../components/Input';
import { createCourse } from '../../../redux/features/courseSlice'; // import the actions
import { AppDispatch } from '../../../redux/store';
import { Colors } from '../../../theme';
import { fenceTypes, Fonts, getUser, obstacleList, Screens } from '../../../utils';
import { CourseMapObstacle, normalizeCourseMapObstacles } from '../../../utils/courseMap';

type Obstacle = CourseMapObstacle & {
  fenceType: string;
  strides: string;
  line: string;
  riderNotes: string;
};

type AddCourseDraft = {
  name?: string;
  date?: string;
  courseDesigner?: string;
  venue?: string;
  timeAllowed?: string;
  image?: any;
};

const getDraftDate = (value?: string) => {
  const nextDate = value ? new Date(value) : new Date();
  return Number.isNaN(nextDate.getTime()) ? new Date() : nextDate;
};

function AddCourse({ navigation, route }: any): React.JSX.Element {
  const dispatch = useDispatch<AppDispatch>();
  const initialDraft: AddCourseDraft = route.params?.courseDraft || {};
  const routeImage = route.params?.image;
  const returnedDraft: AddCourseDraft | undefined = route.params?.courseDraft;
  const mapObstacles = route.params?.mapObstacles;
  const mapUpdatedAt = route.params?.mapUpdatedAt;
  const [courseImage, setCourseImage] = useState(initialDraft.image || route.params?.image);
  const [modalVisible, setModalVisible] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentIndex, setCurrentIndex] = useState<number | null>(null);
  const [name, setName] = useState(initialDraft.name || '');
  const [date, setDate] = useState(getDraftDate(initialDraft.date)); // Initialize date properly
  const [courseDesigner, setCourseDesigner] = useState(initialDraft.courseDesigner || '');
  const [venue, setVenue] = useState(initialDraft.venue || '');
  const [timeAllowed, setTimeAllowed] = useState(initialDraft.timeAllowed || '');
  const [fenceType, setFenceType] = useState('Vertical');
  const [strides, setStrides] = useState('');
  const [line, setLine] = useState('Straight');
  const [riderNotes, setRiderNotes] = useState('');
  const [obstacles, setObstacles] = useState<Obstacle[]>([]);
  const [show, setShow] = useState(false);
  const [loader, setLoader] = useState(false);
  const [message, setMessage] = useState('');
  const [showMessage, setShowMessage] = useState(false);
  const [selected, setSelected] = React.useState([]);

  useEffect(() => {
    if (routeImage) {
      setCourseImage(routeImage);
    }
  }, [routeImage]);

  useEffect(() => {
    if (returnedDraft) {
      setName(returnedDraft.name || '');
      setDate(getDraftDate(returnedDraft.date));
      setCourseDesigner(returnedDraft.courseDesigner || '');
      setVenue(returnedDraft.venue || '');
      setTimeAllowed(returnedDraft.timeAllowed || '');
      setCourseImage(returnedDraft.image);
    }

    if (Array.isArray(mapObstacles)) {
      setObstacles(normalizeCourseMapObstacles(mapObstacles));
    }
  }, [returnedDraft, mapObstacles, mapUpdatedAt]);

  const onChange = (event, selectedDate) => {
    const currentDate = selectedDate || date;
    setShow(Platform.OS === 'ios'); // Keep the picker visible for iOS
    setDate(currentDate);
  };

  const openModalForEdit = (index: number) => {
    const obstacle = obstacles[index];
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

  const openCourseMapBuilder = () => {
    navigation.navigate(Screens.CourseMapBuilder, {
      returnScreen: Screens.AddCourse,
      obstacles: normalizeCourseMapObstacles(obstacles),
      backgroundImage: courseImage?.uri,
      courseDraft: {
        name,
        date: date.toISOString(),
        courseDesigner,
        venue,
        timeAllowed,
        image: courseImage,
      },
    });
  };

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
    Keyboard.dismiss()
    setLoader(true);
    setTimeout(async () => {
      try {
        if (!validateForm()) {
          return;
        }

        const user = await getUser();
        const formdata = new FormData();
        formdata.append("courseDesigner", courseDesigner);
        formdata.append("userId", user?._id);
        formdata.append("date", date.toDateString());
        formdata.append("name", name);
        formdata.append("timeAllowed", timeAllowed);
        formdata.append("venue", venue);
        formdata.append("obstacles", JSON.stringify(obstacles));
        if (courseImage?.uri) {
          formdata.append('courseImage', {
            uri: courseImage.uri,
            name: courseImage.fileName,
            type: courseImage.type,
          });
        }

        const resultAction = await dispatch(createCourse(formdata));
        if (createCourse.fulfilled.match(resultAction)) {
          setMessage('1: Course details saved successfully.');
          setShowMessage(true);

          setTimeout(() => {
            navigation.navigate('Courses');
          }, 100);
        } else {
          if (resultAction?.payload?.error === 'jwt expired') {
            const errorMessage = '2:Your session has expired. Please log in again to continue.';
            setMessage(errorMessage);
            setShowMessage(true);
          }
          else if (resultAction?.payload === 'Network error') {
            setMessage('2:Network error. Please check your internet connection.');
            setShowMessage(true);
          }
          else {
            const errorMessage = '2:Something went wrong.Try again';
            setMessage(errorMessage);
            setShowMessage(true);
          }
        }
      } catch (error) {
        console.error('Failed to save course:', error);
        setMessage('2:Something went wrong.Try again');
        setShowMessage(true);
      } finally {
        setLoader(false);
      }
    }, 100);
  };

  return (
    <View style={styles.screen}>
      <Loader
        loading={loader} />
      <Header
        Title={'Add Course Details'}
        navigation={navigation}
        onPressBack={() => navigation.navigate('Courses')} />

      <KeyboardAwareScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Platform.OS === 'ios' ? hp(4) : hp(8) },
        ]}
        enableOnAndroid={true}
        enableAutomaticScroll={true}        // ← turn this ON
        keyboardShouldPersistTaps="always"  // ← ensures taps focus instead of dismissing
        showsVerticalScrollIndicator={false}
        extraScrollHeight={Platform.select({ ios: 24, android: hp(10) })} // ← lift focused input
        extraHeight={Platform.select({ ios: 0, android: hp(10) })}
        enableResetScrollToCoords={false}
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      >
        <Modal
          visible={showMessage}
          setShowMessage={setShowMessage}
          message={message} />
        <View style={styles.container}>
          <LinearGradient
            colors={['rgba(27,27,29,0.98)', 'rgba(9,9,10,0.99)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroPanel}
          >
            <View style={styles.heroIcon}>
              <Icon name="flag-outline" size={hp(3.4)} color={Colors.accent} />
            </View>
            <View style={styles.heroCopy}>
              <Text style={styles.heroEyebrow}>COURSE SETUP</Text>
              <Text style={styles.heroTitle}>Build a ride-ready course</Text>
              <Text style={styles.heroSubtitle}>
                Add media, course details, and a visual fence map before saving.
              </Text>
              <View style={styles.heroStatsRow}>
                <View style={styles.heroPill}>
                  <Icon name="image-outline" size={hp(1.45)} color={Colors.accent} />
                  <Text style={styles.heroPillText}>{courseImage?.uri ? 'Media added' : 'No media yet'}</Text>
                </View>
                <View style={styles.heroPill}>
                  <Icon name="map-outline" size={hp(1.45)} color={Colors.accent} />
                  <Text style={styles.heroPillText}>{obstacles.length} fence{obstacles.length === 1 ? '' : 's'}</Text>
                </View>
              </View>
            </View>
          </LinearGradient>

          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionEyebrow}>MEDIA</Text>
                <Text style={styles.sectionTitle}>Course reference</Text>
              </View>
              <View style={styles.sectionBadge}>
                <Icon name={courseImage?.uri ? 'checkmark' : 'add'} size={hp(1.8)} color={Colors.ink} />
              </View>
            </View>
            <Image image={courseImage?.uri} />
          </View>

          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionEyebrow}>DETAILS</Text>
                <Text style={styles.sectionTitle}>Course information</Text>
              </View>
              <Icon name="document-text-outline" size={hp(2.5)} color={Colors.accentDeep} />
            </View>
            <Input onChangeValue={setName} value={name} placeholderText='Name' />
            <View style={styles.inputContainer}>
              <Text style={styles.text}>{date ? date.toLocaleDateString() : 'Select Date'}</Text>
              <TouchableOpacity onPress={() => setShow(!show)}>
                <Icon name={show ? 'checkmark-done' : 'calendar-number-sharp'} size={hp(3)} color={Colors.accentDeep} />
              </TouchableOpacity>
            </View>
            {show && (
              <DateTimePicker
                value={date}
                textColor={Colors.secondary3}

                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={onChange}
                minimumDate={new Date(2000, 0, 1)}
                maximumDate={new Date(2100, 11, 31)}
              />

            )}
            <Input onChangeValue={setVenue} value={venue} placeholderText='Venue' />
            <Input onChangeValue={setTimeAllowed} maxLength={15} value={timeAllowed} placeholderText='Maximum Time Allowed' />
          </View>

          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionEyebrow}>COURSE MAP</Text>
                <Text style={styles.sectionTitle}>Fences and ride path</Text>
              </View>
              <View style={styles.sectionBadgeDark}>
                <Text style={styles.sectionBadgeDarkText}>{obstacles.length}</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.addObstacleButton}
              onPress={() => {
                setIsEditing(false);
                setModalVisible(true);
              }}
            >
              <View style={styles.addObstacleIcon}>
                <Icon name={'add'} size={hp(2.6)} color={Colors.ink} />
              </View>
              <View style={styles.addObstacleCopy}>
                <Text style={styles.addObstacleTitle}>Add obstacle details</Text>
                <Text style={styles.addObstacleText}>Fence type, strides, and rider notes</Text>
              </View>
              <Icon name={'chevron-forward'} size={hp(2.2)} color={Colors.inkMuted} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.mapBuilderButton} onPress={openCourseMapBuilder}>
              <View>
                <Text style={styles.mapBuilderTitle}>Interactive map builder</Text>
                <Text style={styles.helperText}>Drag fences, connect lines, and save the ride path</Text>
              </View>
              <Icon name={'map-sharp'} size={hp(3)} color={Colors.ink} />
            </TouchableOpacity>
            <CourseMapPreview
              title="Course Map Draft"
              obstacles={obstacles}
              backgroundImage={courseImage?.uri}
              compact
              onPress={openCourseMapBuilder}
            />
            <FlatList
              data={obstacles}
              renderItem={({ item, index }) => <DropDown item={item} index={index} onEdit={() => openModalForEdit(index)} />}
              keyExtractor={(item, index) => index.toString()}
              contentContainerStyle={styles.flatlistContainer}
              scrollEnabled={false}
              ListEmptyComponent={(
                <View style={styles.emptyObstacleState}>
                  <Icon name="trail-sign-outline" size={hp(2.7)} color={Colors.accentDeep} />
                  <Text style={styles.emptyObstacleText}>No fence details added yet</Text>
                </View>
              )}
            />
          </View>
          <Button
            onPress={handleSaveChanges}
            Title='SAVE COURSE' textStyle={{ color: Colors.ink }}
            style={styles.btn} />
          <Modal1
            animationType="slide"
            transparent={true}
            visible={modalVisible}
            onRequestClose={() => setModalVisible(false)}
          >
            <View style={styles.modalView}>
              <LinearGradient
                colors={['rgba(27,27,29,0.98)', 'rgba(9,9,10,0.99)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.modalContent}
              >
                <View style={styles.modalHeader}>
                  <View style={styles.modalIcon}>
                    <Icon name="trail-sign-outline" size={hp(2.8)} color={Colors.accent} />
                  </View>
                  <Text style={styles.modalTitle}>{isEditing ? 'Edit Obstacle Details' : 'Add Obstacle Details'}</Text>
                  <TouchableOpacity style={styles.modalCloseButton} onPress={() => setModalVisible(false)}>
                    <Icon name={'close'} size={hp(2.2)} color={Colors.neutral1} />
                  </TouchableOpacity>
                </View>
                <SelectList
                  setSelected={(val) => setSelected(val)}
                  data={fenceTypes}
                  boxStyles={styles.inputContainer}
                  save="value"
                  inputStyles={{ color: fenceType ? Colors.neutral2 : Colors.neutral3, fontFamily: Fonts.regular }}
                  dropdownTextStyles={styles.ddtext}
                  dropdownStyles={styles.ddStyles}
                  onSelect={() => setFenceType(selected === '1' ? 'Vertical' : selected)}
                  searchPlaceholder={'Fence Type'}
                  placeholder={'Fence Type'}
                // defaultOption={{ key: 'Vertical', value: 'Vertical' }}
                />
                <SelectList
                  setSelected={(val) => setSelected(val)}
                  data={obstacleList}
                  boxStyles={styles.inputContainer}
                  save="value"
                  inputStyles={{ color: strides ? Colors.neutral2 : Colors.neutral3, fontFamily: Fonts.regular }}
                  dropdownTextStyles={styles.ddtext}
                  dropdownStyles={styles.ddStyles}
                  onSelect={() => setStrides(selected)}
                  searchPlaceholder={'No of Strides'}
                  placeholder={'No of Strides'}
                // defaultOption={{ key: '1', value: '1' }}
                />
                <Input placeholderText='Rider Notes'
                  multiLine={true}
                  onChangeValue={setRiderNotes}
                  value={riderNotes}
                  style={styles.notesInput} />
                <TouchableOpacity style={styles.saveButton} onPress={addOrUpdateObstacle}>
                  <Text style={styles.saveButtonText}>{isEditing ? 'Update' : 'Save'}</Text>
                </TouchableOpacity>
              </LinearGradient>
            </View>
          </Modal1>

        </View>
      </KeyboardAwareScrollView>
    </View >
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  screen: {
    flex: 1,
    backgroundColor: Colors.secondary3,
  },
  scrollContent: {
    backgroundColor: Colors.surfaceMuted,
  },
  container: {
    flex: 1,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    paddingTop: hp(1.2),
  },
  heroPanel: {
    width: wp(92),
    borderRadius: hp(3),
    paddingHorizontal: wp(4.5),
    paddingVertical: hp(2.2),
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(247,184,75,0.24)',
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 6,
    marginBottom: hp(1.4),
  },
  heroIcon: {
    width: hp(7.2),
    height: hp(7.2),
    borderRadius: hp(3.6),
    backgroundColor: 'rgba(247,184,75,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(247,184,75,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: wp(3.2),
  },
  heroCopy: {
    flex: 1,
  },
  heroEyebrow: {
    color: Colors.accent,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.25),
    letterSpacing: 0,
    marginBottom: hp(0.35),
  },
  heroTitle: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(2.35),
    letterSpacing: 0,
  },
  heroSubtitle: {
    color: 'rgba(255,255,255,0.64)',
    fontFamily: Fonts.regular,
    fontSize: hp(1.35),
    lineHeight: hp(1.92),
    marginTop: hp(0.45),
  },
  heroStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: wp(1.5),
    marginTop: hp(1.2),
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(1.4),
    paddingHorizontal: wp(2.2),
    paddingVertical: hp(0.55),
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  heroPillText: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.18),
    marginLeft: wp(0.8),
  },
  sectionCard: {
    width: wp(92),
    borderRadius: hp(2.8),
    backgroundColor: Colors.surface,
    paddingVertical: hp(1.6),
    paddingHorizontal: wp(2.5),
    marginBottom: hp(1.4),
    borderWidth: 1,
    borderColor: 'rgba(16,17,20,0.06)',
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.09,
    shadowRadius: 20,
    elevation: 3,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: wp(2),
    marginBottom: hp(1),
  },
  sectionEyebrow: {
    color: Colors.accentDeep,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.18),
    letterSpacing: 0,
  },
  sectionTitle: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(2.05),
    marginTop: hp(0.25),
  },
  sectionBadge: {
    width: hp(3.5),
    height: hp(3.5),
    borderRadius: hp(1.75),
    backgroundColor: Colors.secondary2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionBadgeDark: {
    minWidth: hp(3.7),
    height: hp(3.7),
    borderRadius: hp(1.85),
    backgroundColor: Colors.secondary3,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: wp(2),
  },
  sectionBadgeDarkText: {
    color: Colors.accent,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.6),
  },
  inputContainer: {
    backgroundColor: Colors.surfaceMuted,
    borderRadius: hp(2.5),
    borderColor: 'rgba(16, 17, 20, 0.08)',
    borderWidth: 1,
    paddingLeft: wp('5%'),
    width: wp('85%'),
    height: hp('7%'),
    alignSelf: 'center',
    marginTop: hp('1.2%'),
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
  notesInput: {
    textAlignVertical: 'top',
  },
  text: {
    fontFamily: Fonts.regular,
    color: Colors.ink,
    fontSize: hp(1.62),
  },
  addObstacleButton: {
    width: wp(85),
    minHeight: hp(7.6),
    alignSelf: 'center',
    borderRadius: hp(2.4),
    backgroundColor: Colors.surfaceMuted,
    borderWidth: 1,
    borderColor: 'rgba(16,17,20,0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(3.4),
    marginTop: hp(0.4),
  },
  addObstacleIcon: {
    width: hp(4.7),
    height: hp(4.7),
    borderRadius: hp(2.35),
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: wp(3),
  },
  addObstacleCopy: {
    flex: 1,
  },
  addObstacleTitle: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.65),
  },
  addObstacleText: {
    color: Colors.inkMuted,
    fontFamily: Fonts.regular,
    fontSize: hp(1.25),
    marginTop: hp(0.25),
  },
  ddtext: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',

  },
  ddStyles: {
    backgroundColor: Colors.surface,
    height: hp(15),
    borderColor: Colors.accent
  },
  modalView: {
    flex: 1,
    paddingBottom: Platform.OS === 'ios' ? hp(25) : 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.52)',
  },
  modalContent: {
    width: wp('90%'),
    borderRadius: hp(3),
    padding: hp(2),
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(247,184,75,0.28)',
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 10,
  },
  modalHeader: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: hp(1.4),
  },
  modalIcon: {
    width: hp(4.8),
    height: hp(4.8),
    borderRadius: hp(2.4),
    backgroundColor: 'rgba(247,184,75,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(247,184,75,0.32)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: wp(2.5),
  },
  modalTitle: {
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(2),
    flex: 1,
    color: Colors.neutral1,
  },
  modalCloseButton: {
    width: hp(3.8),
    height: hp(3.8),
    borderRadius: hp(1.9),
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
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
    fontSize: hp(1.75),
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
  },
  flatlistContainer: {
    marginTop: hp(1),
    paddingHorizontal: wp('1%'),
    paddingBottom: hp(1),
  },
  btn: {
    backgroundColor: Colors.accent,
    marginTop: hp(0.5),
    marginBottom: hp(2),
    color: Colors.neutral1,
    height: hp(6.2),
  },
  helperText: {
    fontFamily: Fonts.regular,
    color: Colors.inkMuted,
    fontSize: wp(2.7),
    marginTop: hp(0.25),
    maxWidth: wp(64),
  },
  mapBuilderButton: {
    width: wp(85),
    backgroundColor: Colors.accent,
    height: hp(8),
    alignSelf: 'center',
    borderRadius: hp(2.4),
    paddingHorizontal: wp(4),
    marginTop: hp(1.2),
    marginBottom: hp(1),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 4,
  },
  mapBuilderTitle: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.72),
  },
  emptyObstacleState: {
    width: wp(85),
    minHeight: hp(7),
    borderRadius: hp(2.2),
    backgroundColor: 'rgba(247,184,75,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(247,184,75,0.28)',
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: wp(2),
  },
  emptyObstacleText: {
    color: Colors.inkMuted,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.35),
  },
  pickerText: {
    fontFamily: Fonts.regular,
    color: Colors.ink,
    width: wp(75),
    fontSize: wp(3.5)
  },
  dropdownText: {
    fontFamily: Fonts.regular,
    color: Colors.ink,
    fontSize: wp(4)
  },
  dropdown: {
    width: wp(75),
    borderRadius: 5,
    color: Colors.primary4
  },
});

export default AddCourse;
