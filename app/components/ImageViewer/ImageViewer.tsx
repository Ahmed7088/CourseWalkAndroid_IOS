import React, {
  Ref,
  forwardRef,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { ImageSourcePropType, View } from "react-native";
import {
  heightPercentageToDP as responsiveHeight,
  widthPercentageToDP as responsiveWidth,
} from "react-native-responsive-screen";
import { Modal } from "../Modal/Modal";
import { ModalAnimatedImage } from "./ModalAnimatedImage";
import { useModalRef } from "../../utils";

interface Props { }

export interface ImageViewerRef {
  openImage?(image: ImageSourcePropType): void;
}

export const ImageViewer = forwardRef(function ImageViewer(
  _props: Props,
  ref: Ref<ImageViewerRef>
) {
  const modalRef = useModalRef();
  const [image, setImage] = useState<any>();

  const openImage = (value: ImageSourcePropType) => {
    setImage?.(value);
    setTimeout(() => {
      modalRef?.current?.openModal?.();
    }, 1);
  };

  useImperativeHandle(ref, () => ({
    openImage,
  }));

  const onRequestClose = () => {
    modalRef?.current?.close?.();
    setImage(null);
  };

  return (
    <View>
      <Modal ref={modalRef} statusBarTranslucent={false}>
        <ModalAnimatedImage
          onRequestClose={onRequestClose}
          height={responsiveHeight(40)}
          width={responsiveWidth(95)}
          image={image}
        />
      </Modal>
    </View>
  );
});

export function useImageViewerRef() {
  const imageViewerRef = useRef<ImageViewerRef>(null);
  return imageViewerRef;
}
