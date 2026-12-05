"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import ImageSlider from "./ImageSlider";
import { FlipWords } from "~/components/ui/flip-words";
import AboutSection from "./AboutSection";
import { useAuthContext } from "~/Context/AuthContext";
import ContactSection from "./ContactSection";
import CategoriesSection from "./CategoriesSection";
import { getHomeContent } from "~/_actions/content";
import type { HomeContent } from "~/types/content";
import { isActive, resolveMediaUrl } from "~/utils/content";

const HomePage: React.FC = () => {
  const { category } = useAuthContext();
  const [homeContent, setHomeContent] = useState<HomeContent | null>(null);

  useEffect(() => {
    // 1. Try to load cached data from localStorage for instant initial render
    const cachedKey = "unishop_home_content";
    const cachedData = localStorage.getItem(cachedKey);
    let initialCached: HomeContent | null = null;

    if (cachedData) {
      try {
        initialCached = JSON.parse(cachedData) as HomeContent;
        setHomeContent(initialCached);
      } catch (e) {
        console.error("Failed to parse cached home content", e);
      }
    }

    // 2. Fetch fresh content from the Server Action / API
    getHomeContent()
      .then((data) => {
        if (data) {
          const freshDataStr = JSON.stringify(data);
          // Only update state and write to localStorage if content has changed
          if (cachedData !== freshDataStr) {
            setHomeContent(data);
            localStorage.setItem(cachedKey, freshDataStr);
          }
        }
      })
      .catch((error) => console.error("Failed to load home content:", error));
  }, []);

  const flipWords =
    homeContent?.flipWords
      ?.filter((word) => isActive(word.is_active))
      ?.sort((a, b) => Number(a.number) - Number(b.number))
      ?.map((word) => word.flip_word_text) ?? ["Merch", "Books", "Beyond"];

  const featuredImages =
    homeContent?.featuredImages
      ?.filter((image) => isActive(image.is_active))
      ?.slice(0, 2) ?? [];

  const about = homeContent?.aboutUs?.[0] ?? null;
  const contact = homeContent?.contactUs?.[0] ?? null;

  return (
    <div className="relative z-[1] flex-1 overflow-hidden bg-opacity-80">
      <div className="flex justify-center">
        <ImageSlider banners={homeContent?.banners} />
      </div>
      <div className="container mx-auto">
        <div className="flex flex-col items-center px-4 py-5 md:px-10">
          <div className="no-custom-typography flex text-center text-2xl md:text-3xl lg:items-center lg:text-5xl">
            <FlipWords words={flipWords} className="font-bold text-red-500" />
            <span className="mt-0.5 block text-xl md:text-2xl lg:text-4xl">
              at UniShop!
            </span>
          </div>
        </div>

        <div className="mx-auto grid grid-cols-1 gap-6 px-4 py-5 lg:grid-cols-2 lg:gap-9">
          {featuredImages.length > 0 ? (
            featuredImages.map((image, index) => {
              const src =
                resolveMediaUrl(image.media_url ?? image.object_path) ||
                `/assets/images/home/hom${index + 1}.png`;

              const imageEl = (
                <div className="relative aspect-[570/350] w-full max-w-[570px] mx-auto overflow-hidden ">
                  <Image
                    src={src}
                    alt={`Featured ${index + 1}`}
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                </div>
              );

              if (image.link_url) {
                const isExternal = image.link_url.startsWith("http");
                return isExternal ? (
                  <a
                    key={image.unishop_featured_image_id}
                    href={image.link_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block w-full"
                  >
                    {imageEl}
                  </a>
                ) : (
                  <Link
                    key={image.unishop_featured_image_id}
                    href={image.link_url}
                    className="block w-full"
                  >
                    {imageEl}
                  </Link>
                );
              }

              return (
                <div key={image.unishop_featured_image_id} className="block w-full">
                  {imageEl}
                </div>
              );
            })
          ) : (
            <>
              <div className="relative aspect-[570/350] w-full max-w-[570px] mx-auto overflow-hidden rounded-lg">
                <Image
                  src="/assets/images/home/hom1.png"
                  alt="hero"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="relative aspect-[570/350] w-full max-w-[570px] mx-auto overflow-hidden rounded-lg">
                <Image
                  src="/assets/images/home/hom2.png"
                  alt="hero"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
            </>
          )}
        </div>

        <CategoriesSection categories={category!} />
        <AboutSection about={about} />
        <ContactSection contact={contact} />
      </div>
    </div>
  );
};

export default HomePage;