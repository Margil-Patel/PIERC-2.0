import React from 'react';
import SocialPostCard from './SocialPostCard';

export default function LinkedInPostCard({ post, index = 0 }) {
  return <SocialPostCard post={post} index={index} platform="linkedin" />;
}
