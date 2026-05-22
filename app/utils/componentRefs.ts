import { useRef } from "react";
import { ModalRef } from "../components/Modal/Modal";

export function useModalRef() {
  const modalRef = useRef<ModalRef>(null);
  return modalRef;
}
