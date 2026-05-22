import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import axios from 'axios';
import React, { useEffect, useState } from 'react';
import {
  Keyboard,
  Image,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import {
  heightPercentageToDP as hp,
  widthPercentageToDP as wp,
} from 'react-native-responsive-screen';

import IonIcon from 'react-native-vector-icons/Ionicons';
import { Button, Header, Input, Loader, Modal } from '../../../components';
import { Colors } from '../../../theme';
import {
  BaseUrl,
  Fonts,
  getProfileCompletion,
  getProfileDisplayName,
  getToken,
  getUser,
  splitProfileLines,
} from '../../../utils';

type EditProfile = {
  email: string;
  firstname: string;
  lastname: string;
  phone: string;
  about: string;
  achievement: string;
  skill: string;
  goal: string;
  image?: string;
};
type RootStackParamList = {
  Login: undefined;
  SignUp: undefined;
  EditProfile: undefined;
};
type EditProfileNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'EditProfile'
>;
type Props = {
  navigation: EditProfileNavigationProp;
};
const PROFILE_PENDING_UPDATE_KEY = 'offline_profile_pending_update_v1';

function EditProfile({ navigation }: Props): React.JSX.Element {
  const [userImage, setUserImage] = useState<any>(null);

  useEffect(() => {
    setLoader(true);
    const fetchUser = async () => {
      try {
        let user = (await getUser()) as any;
        setfirstname(user?.firstname);
        setlastname(user?.lastname);
        setEmail(user?.email);
        setUserImage(user?.image);
        setAchievement(user?.achievement);
        setGoals(user?.goal);
        setSkills(user?.skill);
        setPhone(user?.phone);
        setAbout(user?.about);
        setLoader(false);
      } catch (error) {
        setLoader(false);
        console.error('Failed to fetch user:', error);
      }
    };

    fetchUser(); // Call the async function
  }, []);
  const [image, setImage] = useState<any>({});

  const [email, setEmail] = useState('');
  const [firstname, setfirstname] = useState('');
  const [lastname, setlastname] = useState('');
  const [emailError, setEmailError] = useState('');
  const [firstnameError, setfirstnameError] = useState('');
  const [lastnameError, setlastnameError] = useState('');
  const [achievement, setAchievement] = useState('');
  const [skills, setSkills] = useState('');
  const [goals, setGoals] = useState('');
  const [about, setAbout] = useState('');
  const [phone, setPhone] = useState('');
  const [loader, setLoader] = useState(false);
  const [message, setMessage] = useState('');
  const [showMessage, setShowMessage] = useState(false);
  const validateEmail = (email: string) => {
    if (email === '') {
      setEmailError('Please enter a valid email address.');
      setLoader(false);
      return false;
    }
    const emailRegEx = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegEx.test(email);
  };
  const imagePicker = () => {
    setShowMessage(true);
    setMessage('6:Would you like to take a photo or upload?');
  };
  const imageDelete = () => {
    setShowMessage(true), setMessage('10:Are you sure you want to delete image?')
    // setImage('');
    // setUserImage(null);
  };
  const handleUpdate = async () => {
    Keyboard.dismiss();
    setLoader(true);
    setEmailError('');
    setfirstnameError('');
    setlastnameError('');
    let isValid = true;
    if (!validateEmail(email)) {
      setMessage('2:Please enter a valid email address.');
      setShowMessage(true);
      isValid = false;
      setLoader(false);
    }

    if (firstname === '') {
      setMessage('2:Enter First name.');
      setShowMessage(true);
      setLoader(false);
      isValid = false;
    }
    if (lastname === '') {
      setMessage('2:Enter Last name.');
      setShowMessage(true);
      setLoader(false);
      isValid = false;
    }
    if (phone && phone.trim() !== '') {
      if (phone.length < 7 || phone.length > 15) {
        setMessage('2:Enter a valid phone number.');
        setShowMessage(true);
        setLoader(false);
        isValid = false;
      }
    }
    if (!isValid) return;

    let user = (await getUser()) as any;
    const formdata = new FormData();
    formdata.append('email', email ? email : '');
    formdata.append('firstname', firstname ? firstname : '');
    formdata.append('lastname', lastname ? lastname : '');
    formdata.append('achievement', achievement ? achievement : '');
    formdata.append('goal', goals ? goals : '');
    formdata.append('skill', skills ? skills : '');
    formdata.append('about', about ? about : '');
    formdata.append('phone', phone ? phone : '');
    if (image?.uri) {
      formdata.append('image', {
        uri: image?.uri,
        name: image?.fileName,
        type: image?.type,
      });
    } else {
      if (userImage === '' || userImage === null) {
        formdata.append('image', '');
      }
    }

    if (!user?._id) {
      setLoader(false);
      setMessage('2:Unable to update profile. Please log in again.');
      setShowMessage(true);
      return;
    }

    try {
      const token = await getToken();
      const response = await axios.put(BaseUrl + 'users/' + user._id, formdata, {
        headers: {
          Authorization: token ? `Bearer ${token}` : '',
          'Content-Type': 'multipart/form-data',
        },
      });

      const updatedUser = response?.data;
      if (updatedUser) {
        await AsyncStorage.setItem('user', JSON.stringify(updatedUser));
      }

      setMessage('1:User Updated Successfully!');
      setShowMessage(true);
      setTimeout(() => {
        setShowMessage(false);
        setTimeout(() => {
          navigation.goBack();
        }, 500);
      }, 1000);
    } catch (error: any) {
      if (
        error?.message === 'Network request failed' ||
        error?.message === 'Network Error' ||
        error?.code === 'ERR_NETWORK'
      ) {
        const pendingPayload = {
          userId: user._id,
          email,
          firstname,
          lastname,
          achievement,
          goal: goals,
          skill: skills,
          about,
          phone,
          image: image?.uri ? image : userImage ? { uri: userImage } : '',
          savedAt: new Date().toISOString(),
        };
        await AsyncStorage.setItem(
          PROFILE_PENDING_UPDATE_KEY,
          JSON.stringify(pendingPayload),
        );

        const existingRaw = await AsyncStorage.getItem('user');
        const existingUser = existingRaw ? JSON.parse(existingRaw) : {};
        const localUser = {
          ...existingUser,
          email,
          firstname,
          lastname,
          achievement,
          goal: goals,
          skill: skills,
          about,
          phone,
          image: image?.uri ? image.uri : userImage || '',
        };
        await AsyncStorage.setItem('user', JSON.stringify(localUser));

        setMessage('3:No internet. Profile saved locally and will sync automatically when online.');
      } else if (error?.response?.status === 401) {
        setMessage('2:Your session expired. Please log in again.');
      } else {
        setMessage('2:Failed to update profile. Please try again.');
      }
      setShowMessage(true);
      console.error(error);
    } finally {
      setLoader(false);
    }
  };

  useEffect(() => {
    const trySyncPendingProfile = async () => {
      try {
        const pendingRaw = await AsyncStorage.getItem(PROFILE_PENDING_UPDATE_KEY);
        if (!pendingRaw) return;

        const net = await NetInfo.fetch();
        if (!net.isConnected) return;

        const pending = JSON.parse(pendingRaw);
        if (!pending?.userId) return;

        const token = await getToken();
        const syncForm = new FormData();
        syncForm.append('email', pending.email || '');
        syncForm.append('firstname', pending.firstname || '');
        syncForm.append('lastname', pending.lastname || '');
        syncForm.append('achievement', pending.achievement || '');
        syncForm.append('goal', pending.goal || '');
        syncForm.append('skill', pending.skill || '');
        syncForm.append('about', pending.about || '');
        syncForm.append('phone', pending.phone || '');

        if (pending?.image?.uri) {
          syncForm.append('image', {
            uri: pending.image.uri,
            name: pending.image.fileName || 'profile.jpg',
            type: pending.image.type || 'image/jpeg',
          } as any);
        } else if (pending.image === '') {
          syncForm.append('image', '');
        }

        const res = await axios.put(BaseUrl + 'users/' + pending.userId, syncForm, {
          headers: {
            Authorization: token ? `Bearer ${token}` : '',
            'Content-Type': 'multipart/form-data',
          },
        });

        if (res?.data) {
          await AsyncStorage.setItem('user', JSON.stringify(res.data));
        }
        await AsyncStorage.removeItem(PROFILE_PENDING_UPDATE_KEY);
      } catch {
        // keep pending payload for next online attempt
      }
    };

    trySyncPendingProfile();
  }, []);

  const profileImageUri = image?.uri ? image.uri : userImage;
  const profileDraft = {
    email,
    firstname,
    lastname,
    phone,
    about,
    achievement,
    skill: skills,
    goal: goals,
    image: profileImageUri,
  };
  const completion = getProfileCompletion(profileDraft);
  const displayName = getProfileDisplayName(profileDraft);

  const renderEditorChip = (label: string, index: number, accent = false) => (
    <View key={`${label}-${index}`} style={[styles.previewChip, accent && styles.previewChipAccent]}>
      <Text style={[styles.previewChipText, accent && styles.previewChipTextAccent]}>{label}</Text>
    </View>
  );

  const renderChipPreview = (value: string, emptyLabel: string, accent = false) => {
    const items = splitProfileLines(value);
    if (!items.length) {
      return (
        <View style={styles.previewEmpty}>
          <IonIcon name="add-circle-outline" size={hp(1.8)} color={Colors.accentDeep} />
          <Text style={styles.previewEmptyText}>{emptyLabel}</Text>
        </View>
      );
    }

    return <View style={styles.previewChipRow}>{items.map((item, index) => renderEditorChip(item, index, accent))}</View>;
  };

  const renderSection = (
    title: string,
    subtitle: string,
    icon: string,
    children: React.ReactNode,
  ) => (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionIcon}>
          <IonIcon name={icon} size={hp(2.1)} color={Colors.ink} />
        </View>
        <View style={styles.sectionTitleBlock}>
          <Text style={styles.sectionTitle}>{title}</Text>
          <Text style={styles.sectionSubtitle}>{subtitle}</Text>
        </View>
      </View>
      {children}
    </View>
  );

  const renderCounter = (value: string, max: number) => (
    <Text style={styles.counterText}>{`${(value || '').length}/${max}`}</Text>
  );

  return (
    <View style={styles.screen}>
      <Loader loading={loader} />

      <Modal
        visible={showMessage}
        setImage={setImage}
        imageQuality={0.5}
        setShowMessage={setShowMessage}
        message={message}
        onConfirm={() => {
          setImage(''),
            setUserImage(null)
        }}
      />
      <StatusBar
        barStyle={'light-content'}
        backgroundColor={Colors.secondary3}
      />
      <Header Title={'Edit Profile'} navigation={navigation} />
      <KeyboardAwareScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.formContent}
        enableOnAndroid={true}
        enableAutomaticScroll={true}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        extraScrollHeight={Platform.select({ ios: 24, android: hp(13) })}
        extraHeight={Platform.select({ ios: 0, android: hp(13) })}
        enableResetScrollToCoords={false}
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      >
        <View style={styles.editorHero}>
          <View style={styles.avatarWrap}>
            <TouchableOpacity onPress={imagePicker} activeOpacity={0.86} style={styles.ImageStyle}>
              {profileImageUri ? (
                <Image
                  source={{
                    uri: profileImageUri,
                  }}
                  style={styles.imageUser}
                  resizeMode="cover"
                />
              ) : (
                <IonIcon name="person-outline" size={hp(5.6)} color={Colors.accent} />
              )}
            </TouchableOpacity>
            {profileImageUri ? (
              <TouchableOpacity onPress={imageDelete} activeOpacity={0.84} style={styles.removeImageButton}>
                <IonIcon name="close" size={hp(2)} color={Colors.ink} />
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity onPress={imagePicker} activeOpacity={0.86} style={styles.photoButton}>
              <IonIcon name="camera-outline" size={hp(1.55)} color={Colors.ink} />
              <Text style={styles.photoButtonText}>Photo</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.heroCopy}>
            <Text style={styles.heroKicker}>Profile editor</Text>
            <Text numberOfLines={2} style={styles.heroTitle}>{displayName}</Text>
            <View style={styles.completionTop}>
              <Text style={styles.completionText}>Completion</Text>
              <Text style={styles.completionValue}>{completion.percent}%</Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${completion.percent}%` }]} />
            </View>
          </View>
        </View>

        {renderSection('Identity', 'Name and contact details', 'person-circle-outline', (
          <>
          <Input
            editable={false}
            placeholderText={'Email'}
            style={{ backgroundColor: Colors.surfaceMuted }}
            onChangeValue={setEmail}
            value={email}
            keyboardType="email-address"
          />
          {emailError ? (
            <Text style={styles.errorText}>{emailError}</Text>
          ) : null}
          <Input
            placeholderText={'First Name'}
            onChangeValue={setfirstname}
            value={firstname}
          />
          {firstnameError ? (
            <Text style={styles.errorText}>{firstnameError}</Text>
          ) : null}
          <Input
            placeholderText={'Last Name'}
            onChangeValue={setlastname}
            value={lastname}
          />
          {lastnameError ? (
            <Text style={styles.errorText}>{lastnameError}</Text>
          ) : null}
          <Input
            onChangeValue={setPhone}
            value={phone}
            keyboardType="numeric"
            placeholderText={'Phone #'}
            maxLength={15}
          />
          </>
        ))}

        {renderSection('Riding Bio', 'Short introduction for course sheets', 'newspaper-outline', (
          <>
          <Input
            multiLine={true}
            onChangeValue={setAbout}
            value={about}
            style={styles.multi as any}
            placeholderText={'About me'}
            maxLength={240}
          />
          {renderCounter(about, 240)}
          </>
        ))}

        {renderSection('Skills', 'One skill per line or comma', 'sparkles-outline', (
          <>
          <Input
            multiLine={true}
            onChangeValue={setSkills}
            value={skills}
            style={styles.multi as any}
            placeholderText={'Skills and Strengths'}
          />
          {renderChipPreview(skills, 'Add strengths such as Pace, Turns, Course Memory', true)}
          </>
        ))}

        {renderSection('Goals', 'Current focus and next targets', 'flag-outline', (
          <>
          <Input
            multiLine={true}
            onChangeValue={setGoals}
            value={goals}
            style={styles.multi as any}
            placeholderText={'Goals and Aspirations'}
          />
          {renderChipPreview(goals, 'Add goals such as Clear round or Better rhythm')}
          </>
        ))}

        {renderSection('Achievements', 'Milestones and competition notes', 'ribbon-outline', (
          <>
          <Input
            multiLine={true}
            onChangeValue={setAchievement}
            value={achievement}
            style={styles.multi as any}
            placeholderText={'Achievement'}
          />
          {renderChipPreview(achievement, 'Add training wins or competition milestones', true)}
          </>
        ))}

        <View style={styles.savePanel}>
          <Button
            style={{ backgroundColor: Colors.accent }}
            textStyle={{ color: Colors.ink } as any}
            onPress={handleUpdate}
            Title="Update changes"
          />
          <Text style={styles.saveHint}>
            Offline edits are saved locally and sync when the connection returns.
          </Text>
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.secondary3,
  },
  formContent: {
    backgroundColor: Colors.surfaceMuted,
    paddingBottom: hp(15),
  },
  ImageStyle: {
    width: hp(11),
    height: hp(11),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceDeep,
    borderRadius: hp(5.5),
    borderWidth: 3,
    borderColor: Colors.accent,
    resizeMode: 'contain',
  },
  imageUser: {
    width: '100%',
    height: '100%',
    borderRadius: hp(5.5),
  },
  editorHero: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.secondary3,
    paddingHorizontal: wp(5),
    paddingTop: hp(2),
    paddingBottom: hp(2.6),
    borderBottomLeftRadius: hp(3),
    borderBottomRightRadius: hp(3),
  },
  avatarWrap: {
    alignItems: 'center',
    marginRight: wp(4),
  },
  removeImageButton: {
    position: 'absolute',
    right: -wp(0.5),
    top: hp(0.2),
    width: hp(3.1),
    height: hp(3.1),
    borderRadius: hp(1.55),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent,
    borderWidth: 2,
    borderColor: Colors.secondary3,
  },
  photoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(1.5),
    backgroundColor: Colors.secondary2,
    paddingHorizontal: wp(2.2),
    paddingVertical: hp(0.55),
    marginTop: hp(0.8),
  },
  photoButtonText: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.25),
    marginLeft: wp(0.7),
  },
  heroCopy: {
    flex: 1,
  },
  heroKicker: {
    color: Colors.accent,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.25),
    textTransform: 'uppercase',
  },
  heroTitle: {
    color: Colors.neutral1,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(2.55),
    marginTop: hp(0.45),
  },
  completionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: hp(1.4),
  },
  completionText: {
    color: Colors.neutral3,
    fontFamily: Fonts.medium,
    fontSize: hp(1.25),
  },
  completionValue: {
    color: Colors.accent,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.45),
  },
  progressTrack: {
    height: hp(0.8),
    borderRadius: hp(0.4),
    backgroundColor: 'rgba(255,255,255,0.18)',
    overflow: 'hidden',
    marginTop: hp(0.75),
  },
  progressFill: {
    height: '100%',
    borderRadius: hp(0.4),
    backgroundColor: Colors.accent,
  },
  section: {
    width: wp(90),
    alignSelf: 'center',
    borderRadius: hp(2.2),
    backgroundColor: Colors.surface,
    paddingVertical: hp(1.4),
    paddingHorizontal: wp(2.5),
    marginTop: hp(1.6),
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 3,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(1.5),
    marginBottom: hp(0.6),
  },
  sectionIcon: {
    width: hp(4.2),
    height: hp(4.2),
    borderRadius: hp(2.1),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent,
    marginRight: wp(2.5),
  },
  sectionTitleBlock: {
    flex: 1,
  },
  sectionTitle: {
    color: Colors.ink,
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
    fontSize: hp(1.85),
  },
  sectionSubtitle: {
    color: Colors.inkMuted,
    fontFamily: Fonts.medium,
    fontSize: hp(1.25),
    marginTop: hp(0.2),
  },
  multi: {
    textAlignVertical: 'top',
  },
  counterText: {
    alignSelf: 'flex-end',
    color: Colors.inkMuted,
    fontFamily: Fonts.medium,
    fontSize: hp(1.18),
    marginTop: hp(0.35),
    marginRight: wp(2.2),
  },
  previewChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: wp(85),
    alignSelf: 'center',
    marginTop: hp(0.7),
  },
  previewChip: {
    borderRadius: hp(1.4),
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: wp(2.3),
    paddingVertical: hp(0.55),
    marginRight: wp(1),
    marginBottom: hp(0.7),
  },
  previewChipAccent: {
    backgroundColor: Colors.secondary2,
  },
  previewChipText: {
    color: Colors.ink,
    fontFamily: Fonts.medium,
    fontSize: hp(1.28),
  },
  previewChipTextAccent: {
    fontFamily: Fonts.bold,
    fontWeight: 'bold',
  },
  previewEmpty: {
    width: wp(85),
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: hp(1.6),
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: wp(2.5),
    paddingVertical: hp(0.8),
    marginTop: hp(0.7),
  },
  previewEmptyText: {
    flex: 1,
    color: Colors.inkMuted,
    fontFamily: Fonts.medium,
    fontSize: hp(1.28),
    marginLeft: wp(1),
  },
  savePanel: {
    width: wp(90),
    alignSelf: 'center',
    borderRadius: hp(2.2),
    backgroundColor: Colors.surfaceDeep,
    paddingVertical: hp(1.4),
    paddingHorizontal: wp(2.5),
    marginTop: hp(1.6),
  },
  saveHint: {
    color: Colors.neutral3,
    fontFamily: Fonts.medium,
    fontSize: hp(1.25),
    textAlign: 'center',
    marginTop: hp(1),
    paddingHorizontal: wp(3),
  },
  errorText: {
    color: Colors.danger,
    alignSelf: 'center',
    marginBottom: hp(0.5),
    fontFamily: Fonts.medium,
    fontSize: hp(1.3),
  },
});

export default EditProfile;
