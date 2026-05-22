/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import React from 'react';
import {
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { heightPercentageToDP as hp, widthPercentageToDP as wp } from 'react-native-responsive-screen';
import { Colors } from '../theme';
import { Fonts } from '../utils';
import { HourseIcon } from '../../assets';
import Icon from 'react-native-vector-icons/Ionicons';
import type { CourseCardSyncStatus } from '../utils/courseDashboard';
import { getCoachCommentTotals, type CoachCollaborationComment } from '../utils/coachCollaboration';
import {
    formatDashboardDate,
    getCourseMediaType,
    getCoursePdfStatus,
    getCourseSyncStatus,
} from '../utils/courseDashboard';
import type { CourseOrganizationMetadata } from '../utils/courseFilters';
import {
    formatMediaAnnotationTimestamp,
    getMediaAnnotationCounts,
    resolveMediaAnnotationMediaUri,
    type MediaAnnotationLayer,
} from '../utils/mediaAnnotations';
import MediaAnnotationOverlay from './MediaAnnotationOverlay';

export interface obstacleSchema {
    fenceType: String,
    line: String,
    riderNotes: String,
    strides: String
}
export interface itemProps {
    _id?: string,
    courseDesigner: String,
    userId: String,
    courseImage: String,
    date: String,
    name: String,
    obstacles: [obstacleSchema],
    timeAllowed: String,
    venue: String,
    reviewComments?: CoachCollaborationComment[],
    pdfGeneratedAt?: string,
    pdfPath?: string,
    pdfUrl?: string,
    shared?: boolean,
    sharedAt?: string,
}
export interface Props {
    item: itemProps,
    navigation: any,
    syncStatus?: CourseCardSyncStatus,
    organization?: CourseOrganizationMetadata,
    annotationLayers?: MediaAnnotationLayer[],
    onToggleFavorite?: (item: itemProps) => void,
    onOrganize?: (item: itemProps) => void,
    onExport?: (item: itemProps) => void,
    exporting?: boolean,
}
function Cards(props: Props): React.JSX.Element {
    const {
        item,
        navigation,
        syncStatus,
        organization,
        annotationLayers = [],
        onToggleFavorite,
        onOrganize,
        onExport,
        exporting = false,
        ...otherProps
    } = props



    const obstacleCount = item?.obstacles?.length || 0;
    const commentTotals = getCoachCommentTotals(item?.reviewComments || []);
    const commentChipLabel = commentTotals.open > 0
        ? `${commentTotals.open} open comments`
        : `${commentTotals.total} comments`;
    const mediaType = getCourseMediaType(item?.courseImage as string);
    const resolvedMediaUri = resolveMediaAnnotationMediaUri(item?.courseImage as string);
    const imageAnnotationLayer = annotationLayers.find(
        layer =>
            layer.target.mediaType === 'image' &&
            resolveMediaAnnotationMediaUri(layer.target.mediaUri) === resolvedMediaUri,
    );
    const annotationCounts = getMediaAnnotationCounts(annotationLayers);
    const cardSyncStatus = syncStatus || getCourseSyncStatus(item as any);
    const pdfStatus = getCoursePdfStatus(item as any);
    const hasMap = obstacleCount > 0;
    const difficulty = organization?.difficulty;
    const tags = organization?.tags || [];

    const renderChip = (
        icon: string,
        label: string,
        variant?: 'dark' | 'accent' | 'warning' | 'danger',
    ) => (
        <View style={[
            styles.chip,
            variant === 'dark' && styles.chipDark,
            variant === 'accent' && styles.chipAccent,
            variant === 'warning' && styles.chipWarning,
            variant === 'danger' && styles.chipDanger,
        ]}>
            <Icon
                name={icon}
                size={hp(1.45)}
                color={variant === 'dark' || variant === 'danger' ? Colors.neutral1 : Colors.ink}
            />
            <Text
                numberOfLines={1}
                style={[
                    styles.chipText,
                    (variant === 'dark' || variant === 'danger') && styles.chipTextDark,
                ]}>
                {label}
            </Text>
        </View>
    );

    const renderMediaThumbnail = () => {
        if (mediaType === 'Image' && resolvedMediaUri) {
            return (
                <View style={styles.thumbnail}>
                    <Image
                        source={{ uri: resolvedMediaUri }}
                        style={styles.thumbnailImage}
                        resizeMode="cover"
                    />
                    <MediaAnnotationOverlay compact marks={imageAnnotationLayer?.marks || []} />
                    {annotationCounts.total > 0 && (
                        <View style={styles.annotationBadge}>
                            <Icon name="brush-outline" size={hp(1.2)} color={Colors.ink} />
                            <Text style={styles.annotationBadgeText}>{annotationCounts.total}</Text>
                        </View>
                    )}
                </View>
            );
        }

        if (mediaType === 'Video') {
            const firstTimestamp = annotationCounts.timestamps[0];
            return (
                <View style={[styles.thumbnail, styles.videoThumbnail]}>
                    <Icon name="videocam-outline" size={hp(2.4)} color={Colors.accent} />
                    <Text style={styles.videoThumbnailText}>Video</Text>
                    {annotationCounts.video > 0 && (
                        <View style={styles.videoAnnotationPill}>
                            <Text style={styles.videoAnnotationText}>
                                {formatMediaAnnotationTimestamp(firstTimestamp)}
                            </Text>
                        </View>
                    )}
                </View>
            );
        }

        return (
            <Image
                source={HourseIcon}
                style={styles?.ImageStyle}
            />
        );
    };

    return (
        <View style={styles?.Container}>
            <View style={styles?.MainContainer}>
                {renderMediaThumbnail()}
                <View style={styles?.TextViewContainer}>
                    <View style={styles.titleRow}>
                        <Text numberOfLines={1} style={styles?.TextStyle}>
                            {item?.name}
                        </Text>
                        <TouchableOpacity
                            testID={`course-export-${item?._id || item?.name}`}
                            activeOpacity={0.84}
                            disabled={exporting}
                            style={[styles.iconButton, styles.exportIconButton, exporting && styles.disabledIconButton]}
                            onPress={(event: any) => {
                                event?.stopPropagation?.();
                                onExport?.(item);
                            }}
                        >
                            <Icon
                                name={exporting ? 'hourglass-outline' : 'download-outline'}
                                size={hp(1.9)}
                                color={Colors.ink}
                            />
                        </TouchableOpacity>
                        <TouchableOpacity
                            testID={`favorite-toggle-${item?._id || item?.name}`}
                            activeOpacity={0.84}
                            style={[styles.iconButton, organization?.favorite && styles.favoriteIconButton]}
                            onPress={(event: any) => {
                                event?.stopPropagation?.();
                                onToggleFavorite?.(item);
                            }}
                        >
                            <Icon
                                name={organization?.favorite ? 'star' : 'star-outline'}
                                size={hp(1.9)}
                                color={organization?.favorite ? Colors.ink : Colors.accentDeep}
                            />
                        </TouchableOpacity>
                        <View style={styles.openIcon}>
                            <Icon name="chevron-forward" size={hp(2)} color={Colors.inkMuted} />
                        </View>
                    </View>
                    <Text numberOfLines={1} style={styles?.VenueStye}>
                        {item?.venue || 'Venue not set'}
                    </Text>
                    <View style={styles.chipRow}>
                        {renderChip('calendar-outline', formatDashboardDate(item?.date as string))}
                        {renderChip('location-outline', (item?.venue as string) || 'No venue')}
                        {renderChip('trail-sign-outline', `${obstacleCount} fences`, 'accent')}
                        {renderChip(
                            mediaType === 'Video'
                                ? 'videocam-outline'
                                : mediaType === 'Image'
                                    ? 'image-outline'
                                    : 'remove-circle-outline',
                            mediaType,
                        )}
                        {renderChip('chatbubble-ellipses-outline', commentChipLabel)}
                        {difficulty && renderChip('speedometer-outline', `Level ${difficulty}`, 'accent')}
                        {tags.slice(0, 3).map(tag => renderChip('pricetag-outline', tag))}
                        {tags.length > 3 && renderChip('ellipsis-horizontal-outline', `+${tags.length - 3} tags`)}
                        {cardSyncStatus === 'pending' &&
                            renderChip('cloud-upload-outline', 'Pending sync', 'warning')}
                        {cardSyncStatus === 'failed' &&
                            renderChip('alert-circle-outline', 'Sync failed', 'danger')}
                        {renderChip(
                            pdfStatus === 'Shared' ? 'share-social-outline' : 'document-text-outline',
                            pdfStatus,
                        )}
                        {hasMap && renderChip('map-outline', 'Map', 'dark')}
                    </View>
                    <TouchableOpacity
                        testID={`organize-course-${item?._id || item?.name}`}
                        activeOpacity={0.86}
                        style={styles.organizeButton}
                        onPress={(event: any) => {
                            event?.stopPropagation?.();
                            onOrganize?.(item);
                        }}
                    >
                        <Icon name="options-outline" size={hp(1.55)} color={Colors.ink} />
                        <Text style={styles.organizeButtonText}>Organize</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    Container: {
        backgroundColor: Colors.surface,
        marginHorizontal: ('2%'),
        color: Colors.inkMuted,
        width: wp('90%'),
        borderRadius: hp(2.2),
        alignItems: 'center',
        justifyContent: 'center',
        marginVertical: hp('1%'),
        alignSelf: 'center',
        shadowColor: Colors.shadow,
        shadowOffset: { width: 0, height: 14 },
        shadowOpacity: 0.13,
        shadowRadius: 20,
        elevation: 6,
        overflow: 'hidden',
    },
    MainContainer: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        padding: wp('3.4%'),
        minHeight: hp(14),

    },
    ImageStyle: {
        width: hp(8.2),
        height: hp(8.2),
        borderRadius: hp(2),
        backgroundColor: Colors.surfaceMuted,
    },
    thumbnail: {
        width: hp(8.2),
        height: hp(8.2),
        borderRadius: hp(2),
        overflow: 'hidden',
        backgroundColor: Colors.surfaceDeep,
    },
    thumbnailImage: {
        width: '100%',
        height: '100%',
    },
    annotationBadge: {
        position: 'absolute',
        right: 4,
        bottom: 4,
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: hp(1.2),
        backgroundColor: Colors.accent,
        paddingHorizontal: 5,
        paddingVertical: 2,
    },
    annotationBadgeText: {
        color: Colors.ink,
        fontFamily: Fonts.bold,
        fontWeight: 'bold',
        fontSize: hp(1.05),
        marginLeft: 2,
    },
    videoThumbnail: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    videoThumbnailText: {
        color: Colors.neutral1,
        fontFamily: Fonts.bold,
        fontWeight: 'bold',
        fontSize: hp(1.25),
        marginTop: hp(0.3),
    },
    videoAnnotationPill: {
        position: 'absolute',
        bottom: 4,
        alignSelf: 'center',
        borderRadius: hp(1),
        backgroundColor: Colors.accent,
        paddingHorizontal: 5,
        paddingVertical: 2,
    },
    videoAnnotationText: {
        color: Colors.ink,
        fontFamily: Fonts.bold,
        fontWeight: 'bold',
        fontSize: hp(0.95),
    },

    TextViewContainer: {
        flexDirection: 'column',
        flex: 1,
        paddingLeft: wp('3.5%'),
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    TextStyle: {
        color: Colors.ink,
        fontWeight:'bold',

        fontFamily: Fonts.bold,
        fontSize: hp('2%'),
        flex: 1,
    },
    VenueStye: {
        fontFamily: Fonts.regular,
        marginTop:hp(0.5),
        fontWeight:'400',
        fontSize: hp('1.55%'),
        color: Colors.inkMuted,
    },
    openIcon: {
        width: hp(3.2),
        height: hp(3.2),
        borderRadius: hp(1.6),
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.surfaceMuted,
        marginLeft: wp(1),
    },
    iconButton: {
        width: hp(3.2),
        height: hp(3.2),
        borderRadius: hp(1.6),
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.surfaceMuted,
        marginLeft: wp(1),
    },
    favoriteIconButton: {
        backgroundColor: Colors.accent,
    },
    exportIconButton: {
        backgroundColor: Colors.secondary2,
    },
    disabledIconButton: {
        opacity: 0.62,
    },
    chipRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginTop: hp(1.2),
    },
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        maxWidth: wp(35),
        borderRadius: hp(1.4),
        backgroundColor: Colors.surfaceMuted,
        paddingHorizontal: wp(2),
        paddingVertical: hp(0.45),
        marginRight: wp(1.2),
        marginBottom: hp(0.7),
        borderWidth: 1,
        borderColor: 'rgba(16,17,20,0.06)',
    },
    chipAccent: {
        backgroundColor: Colors.secondary2,
        borderColor: Colors.secondary2,
    },
    chipWarning: {
        backgroundColor: Colors.accent,
        borderColor: Colors.accent,
    },
    chipDanger: {
        backgroundColor: Colors.danger,
        borderColor: Colors.danger,
    },
    chipDark: {
        backgroundColor: Colors.secondary3,
        borderColor: Colors.secondary3,
    },
    chipText: {
        color: Colors.ink,
        fontFamily: Fonts.medium,
        fontSize: hp(1.22),
        marginLeft: wp(0.8),
        flexShrink: 1,
    },
    chipTextDark: {
        color: Colors.neutral1,
    },
    organizeButton: {
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: hp(1.5),
        backgroundColor: Colors.secondary2,
        paddingHorizontal: wp(2.2),
        paddingVertical: hp(0.55),
        marginTop: hp(0.4),
    },
    organizeButtonText: {
        color: Colors.ink,
        fontFamily: Fonts.bold,
        fontWeight: 'bold',
        fontSize: hp(1.25),
        marginLeft: wp(0.8),
    },

});

export default Cards;
