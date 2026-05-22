import React, {
  forwardRef,
  Ref,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import {
  ModalProps,
  Platform,
  Modal as RNModal,
  StyleProp,
  StyleSheet,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
import {
  heightPercentageToDP as responsiveHeight,
  widthPercentageToDP as responsiveWidth,
} from "react-native-responsive-screen";

interface Props extends ModalProps {
  contentStyle?: StyleProp<ViewStyle>;
  closeModal?(): any;
  statusBarTranslucent?: boolean;
  style?: StyleProp<ViewStyle>;
  onRequestClose?(): void;
  initialValue?: boolean;
}

export interface ModalRef {
  toggleModal?(): void;
  openModal?(): void;
  close?(): void;
  setVisibility?(value: boolean): void;
}

export const Modal = forwardRef(function Modal(
  props: Props,
  ref: Ref<ModalRef>
) {
  const {
    children,
    style,
    contentStyle,
    closeModal,
    onRequestClose,
    initialValue,
    ...restProps
  } = props;

  const [modalVisible, setModalVisible]: any = useState(!!initialValue);

  const toggleModal = () => {
    setModalVisible((p: boolean) => !p);
  };
  const setVisibility = (value: boolean) => {
    setModalVisible(value);
  };

  const close = () => {
    setModalVisible(false);
  };

  const openModal = () => {
    setModalVisible(true);
  };

  useImperativeHandle(ref, () => ({
    toggleModal,
    openModal,
    close,
    setVisibility,
  }));

  const onCloseModal = () => {
    onRequestClose?.();
    closeModal?.();
    close();
  };

  return (
    <RNModal
      visible={modalVisible}
      onRequestClose={onCloseModal}
      transparent
      statusBarTranslucent={true}
      {...restProps}
    >
      <View style={[styles.container, style]}>
        <TouchableOpacity
          style={styles.touchableArea}
          onPress={onRequestClose || toggleModal}
        />
        <View style={[styles.modalContentContainer, contentStyle]}>
          {children}
        </View>
      </View>
    </RNModal>
  );
});

Modal.defaultProps = {
  animationType: "fade",
  statusBarTranslucent: true,
};

const styles = StyleSheet.create({
  container: {
    width: responsiveWidth(100),
    ...(Platform.OS === "ios"
      ? { flex: 1 }
      : { height: responsiveHeight(100) + responsiveHeight(5) }),
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(17, 16, 20, 0.9)",
  },
  touchableArea: {
    position: "absolute",
    flex: 1,
    height: responsiveHeight(110),
    width: responsiveWidth(100),
  },
  modalContentContainer: {
    justifyContent: "center",
    alignItems: "center",
  },
});
